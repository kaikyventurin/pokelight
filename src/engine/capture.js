'use strict';
const { SPECIES } = require('../data/species');

// Fórmula de captura própria: considera PV restantes, taxa da espécie, cápsula, estado e multiplicador do servidor.
function captureChance(target, item, { turn = 1, catchMult = 1, rng = Math.random } = {}) {
  if (item.id === 'capsula_mestra') return { chance: 1, shakes: 3, caught: true };
  const sp = SPECIES[target.speciesId];
  let ball = item.mult || 1;
  if (item.firstTurn && turn <= 1) ball = item.firstTurn;
  if (item.typeBonus && target.types.some(t => item.typeBonus.types.includes(t))) ball = item.typeBonus.mult;
  const statusBonus = target.status === 'sleep' || target.status === 'freeze' ? 2.5 : target.status ? 1.5 : 1;
  const hpFactor = (3 * target.maxHp - 2 * target.hp) / (3 * target.maxHp);
  const levelPenalty = target.level > 30 ? Math.max(0.6, 1 - (target.level - 30) / 100) : 1;
  const a = sp.catchRate * ball * statusBonus * hpFactor * catchMult * levelPenalty;
  const chance = Math.min(1, a / 255);
  const caught = rng() < chance;
  const shakes = caught ? 3 : Math.min(2, Math.floor(rng() * 3 * chance + rng()));
  return { chance, shakes, caught };
}

// Lançamento rápido no canal de aparições (sem batalha, primal com PV cheio)
function quickThrowChance(speciesId, level, item, catchMult = 1) {
  const fake = { speciesId, level, types: SPECIES[speciesId].types, hp: 100, maxHp: 100, status: null };
  return captureChance(fake, item, { turn: 1, catchMult: catchMult * 0.75 }).chance;
}

module.exports = { captureChance, quickThrowChance };
