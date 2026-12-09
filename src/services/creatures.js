'use strict';
const Creature = require('../models/Creature');
const { SPECIES } = require('../data/species');
const { MOVES } = require('../data/moves');
const { calcStats, evolutionFor, movesLearnedAt, xpForLevel, MAX_LEVEL, defaultMoves } = require('../engine/stats');
const { tick, DEFAULT_CARE } = require('../engine/care');
const { UserError } = require('../util/errors');

const PARTY_MAX = 6;
const BOX_SIZE = 30;

const nameOf = c => c.nickname || SPECIES[c.speciesId]?.name || 'Ovo';
const statsOf = c => calcStats(c.speciesId, c.level, c.genes, c.training, c.nature);

async function party(guildId, ownerId) {
  const list = await Creature.find({ guildId, ownerId, location: 'party' }).sort({ slot: 1, createdAt: 1 });
  return list;
}
const box = (guildId, ownerId, page = 0) => Creature.find({ guildId, ownerId, location: 'box' }).sort({ favorite: -1, createdAt: 1 }).skip(page * BOX_SIZE).limit(BOX_SIZE);
const boxCount = (guildId, ownerId) => Creature.countDocuments({ guildId, ownerId, location: 'box' });

async function getOwned(i, id, ownerId = i.user.id) {
  let c = null;
  try { c = await Creature.findOne({ _id: id, guildId: i.guildId, ownerId }); } catch { c = null; }
  if (!c) throw new UserError('Esse primal não foi encontrado na sua coleção.', { icon: 'busca' });
  return c;
}

// Atualiza fome/energia/felicidade pelo tempo decorrido
function refreshCare(c) {
  if (c.isEgg) return c;
  const care = tick(c.care?.toObject ? c.care.toObject() : c.care);
  c.care = care;
  return c;
}

// Cria um primal para o jogador, colocando na equipe se houver espaço
async function give(guildId, ownerId, data, { caughtWith = 'capsula', zone = null, forceBox = false } = {}) {
  const count = await Creature.countDocuments({ guildId, ownerId, location: 'party' });
  const toParty = !forceBox && count < PARTY_MAX;
  const sp = SPECIES[data.speciesId];
  const stats = calcStats(data.speciesId, data.level, data.genes, data.training, data.nature);
  return Creature.create({
    guildId, ownerId, originalOwnerId: ownerId,
    speciesId: data.speciesId, nickname: data.nickname || null, level: data.level,
    xp: data.xp ?? xpForLevel(sp.growth, data.level), nature: data.nature, gender: data.gender, shiny: !!data.shiny,
    genes: data.genes, training: data.training || {}, hp: Math.min(stats.hp, data.hp ?? stats.hp), status: data.status || null,
    moves: (data.moves?.length ? data.moves : defaultMoves(data.speciesId, data.level)).map(m => ({ id: m.id, pp: m.pp ?? MOVES[m.id].pp })),
    location: toParty ? 'party' : 'box', slot: toParty ? count : 0, caughtWith, caughtZone: zone, caughtLevel: data.level,
    isEgg: !!data.isEgg, hatchAt: data.hatchAt || null, care: { ...DEFAULT_CARE(), ...(data.care || {}) }
  });
}

async function normalizeSlots(guildId, ownerId) {
  const list = await party(guildId, ownerId);
  await Promise.all(list.map((c, idx) => (c.slot !== idx ? Creature.updateOne({ _id: c._id }, { slot: idx }) : null)));
}

function heal(c) {
  const s = statsOf(c);
  c.hp = s.hp; c.status = null;
  c.moves = c.moves.map(m => ({ id: m.id, pp: MOVES[m.id].pp }));
}

// Aplica o resultado de uma batalha ao documento
function syncFromBattler(c, b) {
  c.level = b.level; c.xp = b.xp; c.hp = Math.max(0, b.hp); c.status = b.hp > 0 ? b.status : null;
  c.moves = b.moves.map(m => ({ id: m.id, pp: m.pp }));
  c.training = b.training;
  for (const m of b.newMoves || []) if (!c.pendingMoves.includes(m) && !c.moves.some(x => x.id === m)) c.pendingMoves.push(m);
  c.markModified('training');
}

// Sobe níveis fora de batalha (treino, fruto ancestral, expedição)
function addXp(c, amount) {
  const sp = SPECIES[c.speciesId];
  const log = [];
  if (c.level >= MAX_LEVEL) return log;
  c.xp += amount;
  const oldMax = statsOf(c).hp;
  while (c.level < MAX_LEVEL && c.xp >= xpForLevel(sp.growth, c.level + 1)) {
    c.level++;
    log.push(`subiu para o nível **${c.level}**`);
    for (const mid of movesLearnedAt(c.speciesId, c.level)) {
      if (c.moves.some(m => m.id === mid)) continue;
      if (c.moves.length < 4) { c.moves.push({ id: mid, pp: MOVES[mid].pp }); log.push(`aprendeu **${MOVES[mid].name}**`); }
      else if (!c.pendingMoves.includes(mid)) { c.pendingMoves.push(mid); log.push(`quer aprender **${MOVES[mid].name}**`); }
    }
  }
  const newMax = statsOf(c).hp;
  if (c.hp > 0) c.hp = Math.min(newMax, c.hp + (newMax - oldMax));
  return log;
}

function levelTo(c, level) {
  const sp = SPECIES[c.speciesId];
  return addXp(c, Math.max(0, xpForLevel(sp.growth, level) - c.xp));
}

// Evolui o primal (mantém apelido, genes e golpes)
function evolve(c, to) {
  const from = c.speciesId;
  const oldMax = statsOf(c).hp;
  c.speciesId = to;
  const newMax = statsOf(c).hp;
  c.hp = c.hp > 0 ? Math.min(newMax, c.hp + (newMax - oldMax)) : 0;
  for (const mid of movesLearnedAt(to, c.level)) if (!c.moves.some(m => m.id === mid) && !c.pendingMoves.includes(mid)) {
    if (c.moves.length < 4) c.moves.push({ id: mid, pp: MOVES[mid].pp }); else c.pendingMoves.push(mid);
  }
  return { from, to };
}

const canEvolveByLevel = c => !c.evolutionLock && !c.isEgg ? evolutionFor(c.speciesId, { level: c.level }) : null;

// Nível máximo dos selvagens e treinadores aleatórios para este jogador: o limite da cidade, mas nunca muito
// acima do primal mais forte da equipe (assim quem acabou de chegar a uma cidade não enfrenta o teto dela).
const ENCOUNTER_MARGIN = 5;
async function encounterCap(guildId, t) {
  const { levelCap } = require('../data/world');
  const team = (await party(guildId, t.userId)).filter(c => !c.isEgg);
  const top = team.reduce((a, c) => Math.max(a, c.level), 0) || 5;
  return Math.max(2, Math.min(levelCap(t), top + ENCOUNTER_MARGIN));
}

module.exports = { PARTY_MAX, BOX_SIZE, nameOf, statsOf, party, box, boxCount, getOwned, refreshCare, give, normalizeSlots, heal, syncFromBattler, addXp, levelTo, evolve, canEvolveByLevel, encounterCap };
