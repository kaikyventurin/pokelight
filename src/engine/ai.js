'use strict';
// IA dos primais selvagens e treinadores NPC.
const { MOVES } = require('../data/moves');
const { effectiveness } = require('../data/types');

function moveScore(me, foe, move, kind) {
  if (move.cat === 'S') {
    if (move.heal) return me.hp / me.maxHp < 0.4 ? 90 : 0;
    if (move.status) return foe.status ? 0 : 35;
    if (move.confuse) return foe.confusion ? 0 : 25;
    if (move.stage) {
      const st = Object.keys(move.stage.stats)[0];
      const t = move.stage.who === 'self' ? me : foe;
      return Math.abs(t.stages[st]) >= 2 ? 0 : (me.hp / me.maxHp > 0.6 ? 28 : 8);
    }
    return 5;
  }
  const physical = move.cat === 'F';
  const ratio = physical ? me.stats.atk / foe.stats.def : me.stats.spa / foe.stats.spd;
  const stab = me.types.includes(move.type) ? 1.5 : 1;
  const eff = effectiveness(move.type, foe.types);
  let score = move.power * (move.hits ? 3 : 1) * stab * eff * ratio * ((move.acc ?? 100) / 100);
  if (move.recoil && me.hp / me.maxHp < 0.3) score *= 0.6;
  if (kind === 'wild') score = Math.sqrt(score) * 6; // selvagens são menos estratégicos
  return score;
}

function chooseAction(state, s, rng = Math.random) {
  const side = state.sides[s];
  const me = side.team[side.active];
  const foe = state.sides[1 - s].team[state.sides[1 - s].active];
  // treinadores usam poções quando estão mal
  if (state.kind !== 'wild' && me.hp / me.maxHp < 0.25 && rng() < (state.settings?.elite ? 0.85 : 0.6)) {
    for (const item of ['hiper_pocao', 'super_pocao', 'pocao']) if (side.items?.[item] > 0) return { type: 'item', item, target: side.active };
  }
  const usable = me.moves.map((m, index) => ({ m, index, move: MOVES[m.id] })).filter(x => x.m.pp > 0);
  if (!usable.length) return { type: 'move', index: -1 };
  const scored = usable.map(x => ({ ...x, score: Math.max(0.5, moveScore(me, foe, x.move, state.kind)) }));
  // líderes de ginásio e da Liga quase sempre jogam o melhor golpe; treinadores comuns erram mais
  const randomness = state.settings?.elite ? 0.05 : 0.25;
  if (state.kind === 'wild' || rng() < randomness) {
    const total = scored.reduce((a, x) => a + x.score, 0);
    let r = rng() * total;
    for (const x of scored) { r -= x.score; if (r <= 0) return { type: 'move', index: x.index }; }
  }
  scored.sort((a, b) => b.score - a.score);
  return { type: 'move', index: scored[0].index };
}

function chooseSwitch(state, s) {
  const side = state.sides[s];
  const foe = state.sides[1 - s].team[state.sides[1 - s].active];
  let best = -1; let bestScore = -Infinity;
  side.team.forEach((b, i) => {
    if (b.hp <= 0) return;
    const off = Math.max(...b.types.map(t => effectiveness(t, foe.types)));
    const def = Math.max(...foe.types.map(t => effectiveness(t, b.types)));
    const score = off * 2 - def + b.level / 100;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

module.exports = { chooseAction, chooseSwitch, moveScore };
