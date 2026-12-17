'use strict';
// Progresso por região. Cada região tem seu próprio "save": moedas, itens, insígnias, Liga, Torre,
// criadouro, nomes das caixas e os primais. Nome, visual, Códex, estatísticas, conquistas, missões e nível
// de treinador são da conta inteira.
//
// Os primais das regiões que não estão em jogo ficam guardados com o dono "<usuário>~<região>", assim
// nenhuma tela do jogo os enxerga até o treinador voltar para aquela região.
const Creature = require('../models/Creature');
const Battle = require('../models/Battle');
const Trade = require('../models/Trade');
const { REGIONS, REGION_LIST, regionOf } = require('../data/world');
const { UserError } = require('../util/errors');

// Campos do treinador que pertencem à região
const FIELDS = ['money', 'items', 'badges', 'leagueWins', 'leagueProgress', 'hallOfFame', 'starterId', 'favoriteId', 'daycare', 'boxNames', 'tower', 'cooldowns'];
const plain = v => JSON.parse(JSON.stringify(v instanceof Map ? Object.fromEntries(v) : v ?? null));

const parkedOwner = (userId, region) => `${userId}~${region}`;
const current = t => t.region || 'r1';

// Progresso guardado de uma região (a atual vem do próprio treinador)
function saveOf(t, region) {
  if (region === current(t)) return { badges: t.badges || [], leagueWins: t.leagueWins || 0, money: t.money || 0, started: true };
  const s = t.regionSaves?.[region];
  return s ? { ...s, started: true } : { badges: [], leagueWins: 0, money: 0, started: false };
}

// Somas da conta inteira (nível de treinador, conquistas e ranking não caem ao trocar de região)
const totalBadges = t => REGION_LIST.reduce((n, r) => n + (saveOf(t, r.id).badges?.length || 0), 0);
const totalLeagueWins = t => REGION_LIST.reduce((n, r) => n + (saveOf(t, r.id).leagueWins || 0), 0);
const cleared = (t, region) => (saveOf(t, region).leagueWins || 0) > 0;
const unlocked = (t, region) => !REGIONS[region].requires || cleared(t, REGIONS[region].requires);

// Conclui uma viagem interrompida (o bot caiu no meio): os passos são seguros para repetir
async function finishMove(t) {
  const mv = t.regionMove;
  if (!mv) return false;
  if (mv.parked?.length) await Creature.updateMany({ _id: { $in: mv.parked } }, { $set: { ownerId: parkedOwner(t.userId, mv.from) } });
  await Creature.updateMany({ guildId: t.guildId, ownerId: parkedOwner(t.userId, mv.to) }, { $set: { ownerId: t.userId } });
  t.regionMove = null;
  t.markModified('regionMove');
  await t.save();
  return true;
}

// Por que não dá para viajar agora (ou null)
async function blocker(t) {
  if (await Battle.exists({ guildId: t.guildId, users: t.userId, active: true })) return 'Termine (ou fuja de) sua batalha antes de viajar.';
  if (await Trade.exists({ guildId: t.guildId, status: { $in: ['pending', 'open'] }, $or: [{ 'a.userId': t.userId }, { 'b.userId': t.userId }] })) return 'Feche sua troca aberta antes de viajar.';
  return null;
}

// Viaja para outra região. fresh = região nunca jogada (começa do zero: precisa escolher o inicial depois)
async function travel(t, to) {
  const from = current(t);
  if (!REGIONS[to]) throw new UserError('Região desconhecida.');
  if (to === from) throw new UserError(`Você já está em **${REGIONS[to].name}**.`, { icon: 'mapa' });
  if (!unlocked(t, to)) throw new UserError(`Vença a Liga de **${REGIONS[REGIONS[to].requires].name}** para liberar **${REGIONS[to].name}**.`, { icon: 'cadeado', title: 'Região bloqueada' });
  const why = await blocker(t);
  if (why) throw new UserError(why, { icon: 'cadeado' });

  // 1) guarda o progresso da região atual e carrega o da nova
  const saves = { ...(t.regionSaves || {}) };
  saves[from] = Object.fromEntries(FIELDS.map(k => [k, plain(t[k])]));
  const next = saves[to];
  const fresh = !next;
  delete saves[to];
  if (fresh) {
    t.money = 0; t.items = {}; t.badges = []; t.leagueWins = 0; t.leagueProgress = 0; t.hallOfFame = [];
    t.starterId = null; t.favoriteId = null; t.daycare = { parents: [], since: null }; t.boxNames = [];
    t.tower = { floor: 1, best: 0, runs: 0 }; t.cooldowns = { explore: null };
  } else {
    for (const k of FIELDS) if (next[k] !== undefined) t[k] = next[k] ?? (k === 'items' ? {} : null);
  }
  const parked = (await Creature.find({ guildId: t.guildId, ownerId: t.userId }).select('_id').lean()).map(c => c._id);
  t.regionSaves = saves;
  t.markModified('regionSaves');
  t.region = to;
  t.regionMove = { from, to, parked };
  t.markModified('regionMove');
  await t.save();

  // 2) guarda os primais da região que ficou e traz os da nova
  await finishMove(t);
  return { from, to, fresh };
}

module.exports = { FIELDS, current, saveOf, totalBadges, totalLeagueWins, cleared, unlocked, travel, finishMove, parkedOwner, regionOf };
