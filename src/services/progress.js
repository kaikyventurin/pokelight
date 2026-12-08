'use strict';
// Progressão fora de batalha: subida de nível, evolução, uso de itens nos primais e ovos.
const Creature = require('../models/Creature');
const { SPECIES, ORDER, baseForm } = require('../data/species');
const { MOVES } = require('../data/moves');
const { ITEMS } = require('../data/items');
const { NATURES, STAT_KEYS } = require('../data/world');
const { evolutionFor, defaultMoves, calcStats, MAX_LEVEL } = require('../engine/stats');
const { generateCreature, randomGenes, weighted } = require('../engine/generate');
const { clamp, isSleeping } = require('../engine/care');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { UserError } = require('../util/errors');
const creatures = require('./creatures');
const trainers = require('./trainers');
const { log } = require('./logger');

// Evolui por nível (se possível) e devolve linhas + imagem da evolução
async function checkLevelEvolution(c, t, { arts = {}, client, guildId } = {}) {
  const to = creatures.canEvolveByLevel(c);
  if (!to) return { lines: [], files: [] };
  return doEvolve(c, t, to, { arts, client, guildId });
}

async function doEvolve(c, t, to, { arts = {}, client, guildId } = {}) {
  const from = c.speciesId;
  const name = c.nickname || SPECIES[from].name;
  creatures.evolve(c, to);
  trainers.caught(t, to);
  t.stats.evolutions = (t.stats.evolutions || 0) + 1;
  const file = ui.file(await cards.evolutionCard(from, to, { shiny: c.shiny, name, art: arts }), `evolucao-${c._id}.png`);
  if (client) log(client, guildId || c.guildId, 'evolucao', 'Evolução', [`<@${t.userId}>: **${SPECIES[from].name}** evoluiu para **${SPECIES[to].name}**`]);
  return { lines: [`${e('magia')} **${name}** evoluiu para **${SPECIES[to].name}**!`], files: [file] };
}

// XP fora de batalha + evolução automática
async function grantXp(c, t, amount, opts = {}) {
  const before = c.level;
  const lines = creatures.addXp(c, amount).map(l => `${e('sobe')} **${creatures.nameOf(c)}** ${l}.`);
  let files = [];
  if (c.level > before) {
    const evo = await checkLevelEvolution(c, t, opts);
    lines.push(...evo.lines); files = evo.files;
  }
  return { lines, files, levelUp: c.level > before };
}

// Itens que podem ser usados fora de batalha, em um primal
const USABLE_ON_CREATURE = new Set(['comida', 'cura', 'revive', 'status', 'pp', 'cuidado', 'evolucao']);
const SPECIAL_ON_CREATURE = new Set(['fruto_ancestral', 'essencia_genetica', 'pergaminho_temperamento']);
const usableOnCreature = id => !!ITEMS[id] && (USABLE_ON_CREATURE.has(ITEMS[id].kind) || SPECIAL_ON_CREATURE.has(id));

// Diz se o item faz efeito agora (para filtrar listas)
function itemEffect(c, id) {
  const it = ITEMS[id];
  if (!it || c.isEgg) return 'Ovos não podem receber itens.';
  const st = creatures.statsOf(c);
  switch (it.kind) {
    case 'comida':
      if (isSleeping(c.care)) return 'está dormindo';
      if (c.care.hunger >= 100 && !it.energy) return 'está de barriga cheia';
      return null;
    case 'cura': return c.hp <= 0 ? 'está desmaiado — use uma pena' : c.hp >= st.hp ? 'os PV já estão cheios' : null;
    case 'revive': return c.hp > 0 ? 'não está desmaiado' : null;
    case 'status': return !c.status || !it.cures.includes(c.status) ? 'não tem efeito agora' : null;
    case 'pp': return c.moves.every(m => m.pp >= MOVES[m.id].pp) ? 'os PP já estão cheios' : null;
    case 'cuidado': return c.care.health >= 100 ? 'já está saudável' : null;
    case 'evolucao': return evolutionFor(c.speciesId, { item: id }) ? (c.evolutionLock ? 'a evolução está bloqueada' : null) : 'não reage a este cristal';
    default:
      if (id === 'fruto_ancestral') return c.level >= MAX_LEVEL ? 'já está no nível máximo' : null;
      if (SPECIAL_ON_CREATURE.has(id)) return null;
      return 'não pode ser usado em primais';
  }
}

async function useOnCreature(c, t, id, opts = {}) {
  const it = ITEMS[id];
  const why = itemEffect(c, id);
  if (why) throw new UserError(`**${it?.name || id}**: ${creatures.nameOf(c)} ${why}.`, { title: 'Sem efeito', icon: 'mochila' });
  trainers.takeItem(t, id);
  const n = creatures.nameOf(c);
  const st = creatures.statsOf(c);
  const lines = []; let files = [];
  switch (it.kind) {
    case 'comida': {
      const care = c.care;
      care.hunger = clamp(care.hunger + (it.food || 0));
      care.happiness = clamp(care.happiness + (it.happy || 0));
      care.energy = clamp(care.energy + (it.energy || 0));
      lines.push(`${e('comer')} **${n}** comeu **${it.name}**! Fome ${care.hunger}% • Felicidade ${care.happiness}%${it.energy ? ` • Energia ${care.energy}%` : ''}`);
      t.stats.cares = (t.stats.cares || 0) + 1;
      c.markModified('care');
      break;
    }
    case 'cura': { const b = c.hp; c.hp = Math.min(st.hp, c.hp + it.heal); lines.push(`${e('pocao')} **${n}** recuperou **${c.hp - b} PV** (${c.hp}/${st.hp}).`); break; }
    case 'revive': c.hp = Math.max(1, Math.floor(st.hp * it.revive)); c.status = null; lines.push(`${e('pena')} **${n}** foi reanimado com ${c.hp} PV!`); break;
    case 'status': c.status = null; lines.push(`${e('remedio')} **${n}** está curado!`); break;
    case 'pp': c.moves = c.moves.map(m => ({ id: m.id, pp: Math.min(MOVES[m.id].pp, m.pp + it.pp) })); lines.push(`${e('pocao')} Os golpes de **${n}** recuperaram PP.`); break;
    case 'cuidado': c.care.health = 100; c.care.happiness = clamp(c.care.happiness - 3); c.markModified('care'); lines.push(`${e('estetoscopio')} **${n}** tomou o remédio (com careta) e está saudável de novo!`); break;
    case 'evolucao': { const r = await doEvolve(c, t, evolutionFor(c.speciesId, { item: id }), opts); lines.push(...r.lines); files = r.files; break; }
    default:
      if (id === 'fruto_ancestral') {
        const r = await grantXp(c, t, 0, opts);
        creatures.levelTo(c, c.level + 1);
        lines.push(`${e('fruta')} **${n}** comeu o Fruto Ancestral e subiu para o nível **${c.level}**!`);
        const evo = await checkLevelEvolution(c, t, opts);
        lines.push(...r.lines, ...evo.lines); files = evo.files;
      } else if (id === 'essencia_genetica') {
        const fresh = randomGenes();
        const before = { ...(c.genes?.toObject ? c.genes.toObject() : c.genes) };
        c.genes = Object.fromEntries(STAT_KEYS.map(k => [k, Math.max(before[k] || 0, fresh[k])]));
        const up = STAT_KEYS.filter(k => c.genes[k] > (before[k] || 0)).length;
        lines.push(`${e('dna')} Os genes de **${n}** foram reorganizados: **${up}** atributo(s) melhoraram.`);
        c.hp = Math.min(c.hp, creatures.statsOf(c).hp);
      } else if (id === 'pergaminho_temperamento') {
        const opts2 = Object.keys(NATURES).filter(k => k !== c.nature);
        c.nature = opts2[Math.floor(Math.random() * opts2.length)];
        lines.push(`${e('pergaminho')} **${n}** agora tem temperamento **${NATURES[c.nature].name}**.`);
      }
  }
  return { lines, files };
}

// ── Ovos ──
function eggData(speciesId, { genes, shinyRate = 512, hatchMult = 1 } = {}) {
  const base = baseForm(speciesId);
  const sp = SPECIES[base];
  const data = generateCreature(base, 5, { shinyRate, genes });
  data.isEgg = true;
  data.hatchAt = new Date(Date.now() + sp.hatchMinutes * 60_000 / Math.max(0.1, hatchMult));
  return data;
}

// Espécie aleatória para o Ovo Misterioso (sem lendários)
function mysteryEggSpecies() {
  const pool = ORDER.filter(id => { const s = SPECIES[id]; return baseForm(id) === id && !['lendario', 'mitico'].includes(s.rarity) && s.egg !== 'indef'; });
  return weighted(pool.map(id => [id, { comum: 40, incomum: 30, raro: 18, epico: 12 }[SPECIES[id].rarity] || 5]));
}

// Choca os ovos prontos do jogador e devolve as criaturas nascidas
async function hatchReady(guildId, userId, t, cfg) {
  const eggs = await Creature.find({ guildId, ownerId: userId, isEgg: true, hatchAt: { $lte: new Date() } });
  const born = [];
  for (const c of eggs) {
    c.isEgg = false;
    c.hatchAt = null;
    const st = calcStats(c.speciesId, c.level, c.genes, c.training, c.nature);
    c.hp = st.hp;
    if (!c.moves.length) c.moves = defaultMoves(c.speciesId, c.level);
    c.care = { ...c.care.toObject(), happiness: 90, hunger: 70, energy: 100, health: 100, updatedAt: new Date() };
    await c.save();
    trainers.caught(t, c.speciesId);
    t.stats.eggsHatched = (t.stats.eggsHatched || 0) + 1;
    if (c.shiny) t.stats.shinies = (t.stats.shinies || 0) + 1;
    born.push(c);
  }
  if (born.length) await t.save();
  return born;
}

module.exports = { checkLevelEvolution, doEvolve, grantXp, usableOnCreature, itemEffect, useOnCreature, eggData, mysteryEggSpecies, hatchReady, SPECIAL_ON_CREATURE };
