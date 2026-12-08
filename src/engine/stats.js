'use strict';
const { SPECIES } = require('../data/species');
const { MOVES } = require('../data/moves');
const { NATURES, STAT_KEYS } = require('../data/world');

const { MAX_LEVEL } = require('../data/world');
const GROWTH = {
  rapido: n => Math.floor(0.8 * n ** 3),
  medio: n => n ** 3,
  medio_lento: n => Math.max(0, Math.floor(1.2 * n ** 3 - 15 * n ** 2 + 100 * n - 140)),
  lento: n => Math.floor(1.25 * n ** 3)
};
const xpForLevel = (growth, level) => level <= 1 ? 0 : (GROWTH[growth] || GROWTH.medio)(level);

function calcStats(speciesId, level, genes = {}, training = {}, natureId = 'equilibrado') {
  const sp = SPECIES[speciesId];
  const nat = NATURES[natureId] || NATURES.equilibrado;
  const out = {};
  for (const k of STAT_KEYS) {
    const core = Math.floor(((2 * sp.base[k] + (genes[k] || 0) + Math.floor((training[k] || 0) / 4)) * level) / 100);
    if (k === 'hp') out.hp = core + level + 10;
    else {
      let v = core + 5;
      if (nat.plus === k) v = Math.floor(v * 1.1);
      if (nat.minus === k) v = Math.floor(v * 0.9);
      out[k] = v;
    }
  }
  return out;
}

// ── Aprendizado de golpes ──
// Cada espécie aprende golpes dos seus elementos (e alguns neutros) em faixas de nível por "tier".
const TIER_LEVELS = { 1: [1, 1, 5, 9], 2: [13, 17, 21, 25], 3: [29, 33, 37, 41], 4: [45, 50, 55, 60] };
const learnsetCache = new Map();
function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function learnset(speciesId) {
  if (learnsetCache.has(speciesId)) return learnsetCache.get(speciesId);
  const sp = SPECIES[speciesId];
  const list = [];
  const seen = new Set();
  const add = (lvl, id) => { if (!seen.has(id) && MOVES[id]) { seen.add(id); list.push([lvl, id]); } };
  const h = hash(speciesId);
  const all = sp.types.length > 2;
  const pools0 = all ? sp.types : [sp.types[0], sp.types[1], 'neutro'].filter(Boolean);
  const physical = sp.base.atk >= sp.base.spa;
  for (const tier of [1, 2, 3, 4]) {
    const slots = [...TIER_LEVELS[tier]];
    const pools = all ? [...pools0.slice((tier * 5) % pools0.length), ...pools0.slice(0, (tier * 5) % pools0.length)] : pools0;
    const picks = [];
    pools.forEach((type, pi) => {
      const moves = Object.values(MOVES).filter(m => m.type === type && m.tier === tier && !m.signature);
      // prioriza a categoria que combina com a espécie
      moves.sort((a, b) => {
        const fa = a.cat === 'S' ? 1 : (a.cat === 'F') === physical ? 0 : 2;
        const fb = b.cat === 'S' ? 1 : (b.cat === 'F') === physical ? 0 : 2;
        return fa - fb || ((hash(a.id) ^ h) % 7) - ((hash(b.id) ^ h) % 7);
      });
      const take = all ? 1 : type === 'neutro' ? (pools.length === 2 ? 3 : 2) : pi === 0 ? 3 : 2;
      picks.push(...moves.slice(0, take));
    });
    picks.slice(0, slots.length + 1).forEach((m, idx) => add(slots[Math.min(idx, slots.length - 1)] + (idx >= slots.length ? 1 : 0), m.id));
  }
  for (const [lvl, id] of sp.signature) add(lvl, id);
  list.sort((a, b) => a[0] - b[0]);
  learnsetCache.set(speciesId, list);
  return list;
}

const movesLearnedAt = (speciesId, level) => learnset(speciesId).filter(([l]) => l === level).map(([, id]) => id);
function defaultMoves(speciesId, level) {
  const known = learnset(speciesId).filter(([l]) => l <= level).map(([, id]) => id);
  return known.slice(-4).map(id => ({ id, pp: MOVES[id].pp }));
}

// Evolução por nível (e checagem de item/troca)
function evolutionFor(speciesId, { level, item, trade } = {}) {
  const evo = SPECIES[speciesId]?.evo;
  if (!evo) return null;
  if (evo.level && level != null && level >= evo.level && !item && !trade) return evo.to;
  if (evo.item && item === evo.item) return evo.to;
  if (evo.trade && trade) return evo.to;
  return null;
}

function genderFor(speciesId, rnd = Math.random) {
  const f = SPECIES[speciesId].female;
  if (f == null) return 'N';
  return rnd() < f ? 'F' : 'M';
}

const genderSymbol = g => (g === 'F' ? 'F' : g === 'M' ? 'M' : '-');

module.exports = { MAX_LEVEL, GROWTH, xpForLevel, calcStats, learnset, movesLearnedAt, defaultMoves, evolutionFor, genderFor, genderSymbol, TIER_LEVELS };
