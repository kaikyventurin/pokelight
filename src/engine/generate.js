'use strict';
const { SPECIES, RARITY, LEGEND } = require('../data/species');
const { NATURES, STAT_KEYS, ZONES, ZONE, NPC_NAMES, NPC_CLASSES, MAX_LEVEL } = require('../data/world');
const { calcStats, defaultMoves, xpForLevel, genderFor } = require('./stats');

const randInt = (a, b, rng = Math.random) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
function weighted(entries, rng = Math.random) {
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let r = rng() * total;
  for (const [v, w] of entries) { r -= w; if (r <= 0) return v; }
  return entries[entries.length - 1]?.[0];
}

function randomGenes(rng = Math.random) { return Object.fromEntries(STAT_KEYS.map(k => [k, randInt(0, 31, rng)])); }
const randomNature = (rng = Math.random) => pick(Object.keys(NATURES), rng);

function generateCreature(speciesId, level, { shinyRate = 512, rng = Math.random, shiny, genes } = {}) {
  const sp = SPECIES[speciesId];
  if (!sp) throw new Error(`Espécie desconhecida: ${speciesId}`);
  const g = genes || randomGenes(rng);
  // lendários têm ao menos 3 genes perfeitos
  if (!genes && LEGEND.includes(sp.rarity)) for (const k of [...STAT_KEYS].sort(() => rng() - 0.5).slice(0, 3)) g[k] = 31;
  const nature = randomNature(rng);
  const stats = calcStats(speciesId, level, g, {}, nature);
  return {
    speciesId,
    level,
    xp: xpForLevel(sp.growth, level),
    nature,
    gender: genderFor(speciesId, rng),
    shiny: shiny ?? rng() < 1 / Math.max(1, shinyRate),
    genes: g,
    training: {},
    moves: defaultMoves(speciesId, level),
    hp: stats.hp,
    status: null
  };
}

// nível mínimo coerente de cada espécie (formas evoluídas não aparecem abaixo do nível em que evoluem)
const MIN_LEVEL = (() => {
  const min = Object.fromEntries(Object.keys(SPECIES).map(id => [id, 1]));
  for (let pass = 0; pass < 4; pass++) {
    for (const sp of Object.values(SPECIES)) {
      if (!sp.evo?.to || !min[sp.evo.to]) continue;
      const need = sp.evo.level ? sp.evo.level : min[sp.id] + 15;
      min[sp.evo.to] = Math.max(min[sp.evo.to], need, min[sp.id]);
    }
  }
  for (const sp of Object.values(SPECIES)) if (LEGEND.includes(sp.rarity)) min[sp.id] = Math.max(min[sp.id], 50);
  return min;
})();

// Escolhe a espécie de uma aparição numa zona (cap = nível máximo permitido pela cidade do jogador)
function pickSpecies(zone, { legendaries = true, rng = Math.random, legendaryMult = 1, cap = MAX_LEVEL } = {}) {
  const ok = id => SPECIES[id] && (legendaries || !LEGEND.includes(SPECIES[id].rarity));
  const fits = zone.species.filter(id => ok(id) && MIN_LEVEL[id] <= cap);
  // se nada da zona cabe no limite, usa as formas iniciais dela
  const list = fits.length ? fits : zone.species.filter(id => ok(id) && !Object.values(SPECIES).some(o => o.evo?.to === id));
  const entries = (list.length ? list : zone.species.filter(ok))
    .map(id => [id, RARITY[SPECIES[id].rarity].weight * (SPECIES[id].rarity === 'lendario' ? legendaryMult : 1)]);
  return weighted(entries, rng);
}

function levelFor(zone, speciesId, rng = Math.random, cap = MAX_LEVEL) {
  const [a, b] = zone.levels;
  const hi = Math.max(1, Math.min(b, cap));
  const lo = Math.min(a, hi);
  let lvl = randInt(lo, hi, rng);
  // garante coerência com a evolução (ex.: forma final não aparece em nível baixo)
  lvl = Math.max(lvl, MIN_LEVEL[speciesId] || 1);
  return Math.max(1, Math.min(MAX_LEVEL, cap, lvl));
}

// Ajusta um primal ao limite da cidade (aparições do canal são compartilhadas por todos):
// mantém espécie, genes, temperamento, gênero e brilho, e recalcula nível, atributos e golpes.
function fitToCap(creature, cap) {
  if (!creature || creature.level <= cap) return creature;
  const level = Math.max(1, cap);
  const stats = calcStats(creature.speciesId, level, creature.genes, creature.training || {}, creature.nature);
  return { ...creature, level, xp: xpForLevel(SPECIES[creature.speciesId].growth, level), moves: defaultMoves(creature.speciesId, level), hp: stats.hp, status: null };
}

// Zona aleatória para canais em modo automático (favorece zonas iniciais)
function autoZone(rng = Math.random) {
  // peso maior para as zonas iniciais de cada região
  const pos = {};
  return weighted(ZONES.map(z => { pos[z.region] = (pos[z.region] || 0) + 1; return [z, Math.max(1, 12 - (pos[z.region] - 1) * 1.3)]; }), rng);
}

function wildFor(zoneId, opts = {}) {
  const zone = ZONE[zoneId] || autoZone(opts.rng);
  const speciesId = opts.speciesId || pickSpecies(zone, opts);
  const level = opts.level || levelFor(zone, speciesId, opts.rng, opts.cap);
  return { zone: zone.id, creature: generateCreature(speciesId, level, opts) };
}

// Treinador aleatório de exploração
function randomTrainer(zone, rng = Math.random, cap = MAX_LEVEL) {
  const size = randInt(1, Math.min(4, 1 + zone.badges), rng);
  const team = Array.from({ length: size }, () => {
    const sp = pickSpecies(zone, { legendaries: false, rng, cap });
    return fitToCap(generateCreature(sp, levelFor(zone, sp, rng, cap), { shinyRate: 4096, rng }), cap);
  });
  const name = `${pick(NPC_CLASSES, rng)} ${pick(NPC_NAMES, rng)}`;
  const money = Math.floor(team.reduce((a, c) => a + c.level, 0) * 28);
  return { name, team, money, items: { pocao: zone.badges >= 2 ? 1 : 0, super_pocao: zone.badges >= 5 ? 1 : 0 } };
}

module.exports = { randInt, pick, weighted, randomGenes, randomNature, generateCreature, pickSpecies, levelFor, fitToCap, MIN_LEVEL, autoZone, wildFor, randomTrainer };
