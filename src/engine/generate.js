'use strict';
const { SPECIES, RARITY } = require('../data/species');
const { NATURES, STAT_KEYS, ZONES, ZONE, NPC_NAMES, NPC_CLASSES } = require('../data/world');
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
  if (!genes && ['lendario', 'mitico'].includes(sp.rarity)) for (const k of [...STAT_KEYS].sort(() => rng() - 0.5).slice(0, 3)) g[k] = 31;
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

// Escolhe a espécie de uma aparição numa zona
function pickSpecies(zone, { legendaries = true, rng = Math.random, legendaryMult = 1 } = {}) {
  const entries = zone.species
    .filter(id => SPECIES[id] && (legendaries || !['lendario', 'mitico'].includes(SPECIES[id].rarity)))
    .map(id => [id, RARITY[SPECIES[id].rarity].weight * (SPECIES[id].rarity === 'lendario' ? legendaryMult : 1)]);
  return weighted(entries, rng);
}

function levelFor(zone, speciesId, rng = Math.random) {
  const [a, b] = zone.levels;
  let lvl = randInt(a, b, rng);
  if (['lendario', 'mitico'].includes(SPECIES[speciesId].rarity)) lvl = Math.max(lvl, 50);
  // garante coerência com a evolução (ex.: forma final não aparece em nível baixo)
  for (const sp of Object.values(SPECIES)) if (sp.evo?.to === speciesId && sp.evo.level) lvl = Math.max(lvl, sp.evo.level);
  return Math.min(100, lvl);
}

// Zona aleatória para canais em modo automático (favorece zonas iniciais)
function autoZone(rng = Math.random) {
  return weighted(ZONES.map((z, i) => [z, Math.max(1, 12 - i * 1.3)]), rng);
}

function wildFor(zoneId, opts = {}) {
  const zone = ZONE[zoneId] || autoZone(opts.rng);
  const speciesId = opts.speciesId || pickSpecies(zone, opts);
  const level = opts.level || levelFor(zone, speciesId, opts.rng);
  return { zone: zone.id, creature: generateCreature(speciesId, level, opts) };
}

// Treinador aleatório de exploração
function randomTrainer(zone, rng = Math.random) {
  const size = randInt(1, Math.min(4, 1 + zone.badges), rng);
  const team = Array.from({ length: size }, () => {
    const sp = pickSpecies(zone, { legendaries: false, rng });
    return generateCreature(sp, levelFor(zone, sp, rng), { shinyRate: 4096, rng });
  });
  const name = `${pick(NPC_CLASSES, rng)} ${pick(NPC_NAMES, rng)}`;
  const money = Math.floor(team.reduce((a, c) => a + c.level, 0) * 28);
  return { name, team, money, items: { pocao: zone.badges >= 2 ? 1 : 0, super_pocao: zone.badges >= 5 ? 1 : 0 } };
}

module.exports = { randInt, pick, weighted, randomGenes, randomNature, generateCreature, pickSpecies, levelFor, autoZone, wildFor, randomTrainer };
