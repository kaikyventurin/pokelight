'use strict';
// Motor de batalha puro (sem Discord): recebe/retorna objetos simples, persistíveis no MongoDB.
const { SPECIES } = require('../data/species');
const { MOVES, STRUGGLE } = require('../data/moves');
const { ITEMS, STATUS } = require('../data/items');
const { effectiveness } = require('../data/types');
const { STAT_NAMES } = require('../data/world');
const { calcStats, xpForLevel, movesLearnedAt, MAX_LEVEL, evolutionFor } = require('./stats');
const { captureChance } = require('./capture');
const ai = require('./ai');
const { ITEM_ICON } = require('../util/emojis');

const STAGE_KEYS = ['atk', 'def', 'spa', 'spd', 'spe', 'acc', 'eva'];
const freshStages = () => Object.fromEntries(STAGE_KEYS.map(k => [k, 0]));
const stageMul = s => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
const accMul = s => (s >= 0 ? (3 + s) / 3 : 3 / (3 - s));
const IMMUNE = { burn: ['chama'], poison: ['toxina', 'metal'], paralysis: ['raio'], freeze: ['gelo'], sleep: [] };

const displayName = b => b.nickname || SPECIES[b.speciesId].name;
const active = (state, s) => state.sides[s].team[state.sides[s].active];
const alive = side => side.team.filter(b => b.hp > 0);
const foeOf = s => 1 - s;

// Cria um combatente a partir de dados de uma criatura (doc do Mongo ou gerada)
function makeBattler(c, opts = {}) {
  const level = opts.levelOverride || c.level;
  const stats = calcStats(c.speciesId, level, c.genes, c.training, c.nature);
  const maxHp = stats.hp;
  const hp = opts.fullHeal || opts.levelOverride ? maxHp : Math.min(maxHp, c.hp ?? maxHp);
  return {
    uid: String(c._id || c.uid || `${c.speciesId}-${Math.random().toString(36).slice(2, 8)}`),
    cid: c._id ? String(c._id) : null,
    speciesId: c.speciesId,
    nickname: c.nickname || null,
    level,
    // nível real do primal (no PvP com nível normalizado, o XP usa este)
    baseLevel: c.level || level,
    xp: c.xp || 0,
    gender: c.gender || 'N',
    shiny: !!c.shiny,
    nature: c.nature || 'equilibrado',
    genes: c.genes || {},
    training: { ...(c.training || {}) },
    types: SPECIES[c.speciesId].types,
    stats,
    maxHp,
    hp,
    moves: (c.moves || []).map(m => ({ id: m.id, pp: opts.fullHeal || opts.levelOverride ? MOVES[m.id].pp : Math.min(m.pp ?? MOVES[m.id].pp, MOVES[m.id].pp), maxPp: MOVES[m.id].pp })),
    status: opts.fullHeal || opts.levelOverride ? null : c.status || null,
    sleepTurns: c.status === 'sleep' ? 2 : 0,
    stages: freshStages(),
    confusion: 0,
    flinch: false,
    facedBy: [],
    happiness: c.care?.happiness ?? 70,
    hunger: c.care?.hunger ?? 70,
    newMoves: [],
    levelUps: 0,
    xpGained: 0
  };
}

function createBattle({ id, kind, sides, settings = {}, meta = {} }) {
  const state = {
    id, kind, turn: 1, over: false, winner: null, endReason: null,
    sides: sides.map(s => ({ id: s.id, name: s.name, ai: !!s.ai, title: s.title || null, team: s.team, active: 0, items: s.items || {}, runAttempts: 0, avatar: s.avatar || null })),
    settings: { xpMult: 1, catchMult: 1, allowCapture: kind === 'wild', allowRun: kind === 'wild', allowItems: kind !== 'pvp', exp: kind !== 'pvp', trainerBonus: kind === 'npc' ? 1.5 : 1, ...settings },
    pending: [null, null],
    needSwitch: [false, false],
    log: [],
    lastMove: null,
    flash: null,
    capture: null,
    meta
  };
  // primeiro primal ativo = primeiro vivo
  state.sides.forEach(side => { const i = side.team.findIndex(b => b.hp > 0); side.active = i < 0 ? 0 : i; });
  markFaced(state);
  state.log.push(kind === 'wild' ? `Um **${displayName(active(state, 1))}** selvagem apareceu!` : `**${state.sides[1].name}** quer batalhar!`);
  state.log.push(`Vai, **${displayName(active(state, 0))}**!`);
  if (kind !== 'wild') state.log.push(`${state.sides[1].name} enviou **${displayName(active(state, 1))}**!`);
  return state;
}

function markFaced(state) {
  for (const s of [0, 1]) {
    const me = active(state, s); const foe = active(state, foeOf(s));
    if (me && foe && me.hp > 0 && !foe.facedBy.includes(me.uid)) foe.facedBy.push(me.uid);
  }
}

// ── Ações ──
function validate(state, s, action) {
  const side = state.sides[s];
  const me = active(state, s);
  if (state.over) throw new Error('A batalha já terminou.');
  if (state.needSwitch[s] && action.type !== 'switch') throw new Error('Escolha um primal para entrar em campo.');
  switch (action.type) {
    case 'move': {
      if (action.index === -1) { if (me.moves.some(m => m.pp > 0)) throw new Error('Ainda há golpes com PP.'); return; }
      const m = me.moves[action.index];
      if (!m) throw new Error('Golpe inválido.');
      if (m.pp <= 0) throw new Error('Este golpe está sem PP.');
      return;
    }
    case 'switch': {
      const t = side.team[action.index];
      if (!t || t.hp <= 0) throw new Error('Este primal não pode lutar.');
      if (action.index === side.active && !state.needSwitch[s]) throw new Error('Este primal já está em campo.');
      return;
    }
    case 'item': {
      if (!state.settings.allowItems) throw new Error('Itens não são permitidos nesta batalha.');
      const item = ITEMS[action.item];
      if (!item || !['cura', 'status', 'revive', 'pp'].includes(item.kind)) throw new Error('Item não utilizável em batalha.');
      const t = side.team[action.target ?? side.active];
      if (!t) throw new Error('Alvo inválido.');
      if (item.kind === 'revive' ? t.hp > 0 : t.hp <= 0) throw new Error(item.kind === 'revive' ? 'Esse primal não está desmaiado.' : 'Esse primal está desmaiado.');
      if (item.kind === 'cura' && t.hp >= t.maxHp) throw new Error('Os PV já estão cheios.');
      if (item.kind === 'status' && !item.cures.includes(t.status)) throw new Error('Esse item não tem efeito agora.');
      return;
    }
    case 'capture': {
      if (!state.settings.allowCapture) throw new Error('Não é possível capturar aqui.');
      if (ITEMS[action.item]?.kind !== 'capsula') throw new Error('Escolha uma cápsula.');
      return;
    }
    case 'run': if (!state.settings.allowRun && state.kind !== 'pvp') throw new Error('Não dá para fugir de uma batalha contra treinador!'); return;
    case 'forfeit': return;
    default: throw new Error('Ação desconhecida.');
  }
}

function submit(state, s, action) {
  validate(state, s, action);
  if (state.needSwitch[s]) {
    doSwitch(state, s, action.index, true);
    state.needSwitch[s] = false;
    markFaced(state);
    return { immediate: true };
  }
  state.pending[s] = action;
  return { immediate: false };
}

const ready = state => !state.over && !state.needSwitch.some(Boolean) && state.pending.every(Boolean);

function autoAI(state, rng = Math.random) {
  for (const s of [0, 1]) {
    const side = state.sides[s];
    if (!side.ai || state.over) continue;
    if (state.needSwitch[s]) { const idx = ai.chooseSwitch(state, s); doSwitch(state, s, idx, true); state.needSwitch[s] = false; markFaced(state); }
    if (!state.pending[s] && !state.needSwitch.some(Boolean)) state.pending[s] = ai.chooseAction(state, s, rng);
  }
}

function priorityOf(state, s, a) {
  if (a.type === 'forfeit') return 100;
  if (a.type === 'run') return 90;
  if (a.type === 'switch') return 80;
  if (a.type === 'item' || a.type === 'capture') return 70;
  const me = active(state, s);
  const move = a.index === -1 ? STRUGGLE : MOVES[me.moves[a.index].id];
  return move.pri || 0;
}
function speedOf(b) { let v = b.stats.spe * stageMul(b.stages.spe); if (b.status === 'paralysis') v *= 0.5; return v; }

// Quadro intermediário do turno: o que a cena mostra depois da ação de um lado e antes da do outro.
const frameOf = state => ({
  sides: JSON.parse(JSON.stringify(state.sides)),
  flash: state.flash, lastMove: state.lastMove, logLen: state.log.length
});

// Resolve o turno. Devolve os quadros intermediários (um depois de cada ação que não seja a última), para a
// interface mostrar primeiro um lado agindo e depois o outro. O estado final é o próprio state.
function resolveTurn(state, rng = Math.random) {
  if (!ready(state)) throw new Error('Aguardando ações.');
  state.log = [];
  state.flash = null;
  state.lastMove = null;
  const frames = [];
  const order = [0, 1].sort((a, b) => {
    const pa = priorityOf(state, a, state.pending[a]); const pb = priorityOf(state, b, state.pending[b]);
    if (pa !== pb) return pb - pa;
    const sa = speedOf(active(state, a)); const sb = speedOf(active(state, b));
    if (sa !== sb) return sb - sa;
    return rng() < 0.5 ? -1 : 1;
  });
  let first = true;
  for (const s of order) {
    if (state.over) break;
    const action = state.pending[s];
    const me = active(state, s);
    if (action.type === 'move' && me.hp <= 0) continue;
    if (!first) frames.push(frameOf(state));
    runAction(state, s, action, rng, first);
    first = false;
    checkFaints(state);
  }
  if (!state.over) endOfTurn(state);
  for (const s of [0, 1]) { const b = active(state, s); if (b) b.flinch = false; }
  state.pending = [null, null];
  state.turn++;
  return frames;
}

function runAction(state, s, action, rng, first) {
  const side = state.sides[s];
  switch (action.type) {
    case 'forfeit':
      state.log.push(`{bandeira} **${side.name}** desistiu da batalha.`);
      finish(state, foeOf(s), 'forfeit');
      return;
    case 'run': {
      const me = active(state, s); const foe = active(state, foeOf(s));
      side.runAttempts++;
      const ok = speedOf(me) >= speedOf(foe) || rng() < 0.35 + 0.15 * side.runAttempts;
      if (ok) { state.log.push('{fugir} Você fugiu em segurança!'); finish(state, null, 'run'); }
      else state.log.push('{xis} Não conseguiu fugir!');
      return;
    }
    case 'switch': {
      doSwitch(state, s, action.index, false);
      markFaced(state);
      return;
    }
    case 'item': useItemInBattle(state, s, action); return;
    case 'capture': tryCapture(state, s, action, rng); return;
    case 'move': executeMove(state, s, action.index, rng, first); return;
  }
}

function doSwitch(state, s, idx, forced) {
  const side = state.sides[s];
  const out = active(state, s);
  if (out) { out.stages = freshStages(); out.confusion = 0; }
  side.active = idx;
  const inc = active(state, s);
  state.log.push(forced ? `${side.ai ? side.name + ' enviou' : 'Vai,'} **${displayName(inc)}**!` : `{troca} ${side.ai ? side.name : 'Você'} trocou: **${displayName(out)}** volta, **${displayName(inc)}** entra!`);
}

function useItemInBattle(state, s, action) {
  const side = state.sides[s];
  const item = ITEMS[action.item];
  const t = side.team[action.target ?? side.active];
  state.used = state.used || [];
  state.used.push({ side: s, item: item.id });
  if (item.kind === 'cura') { const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + item.heal); state.log.push(`{${ITEM_ICON[item.id]||"pacote"}} ${side.ai ? side.name : 'Você'} usou **${item.name}**: ${displayName(t)} recuperou ${t.hp - before} PV.`); }
  else if (item.kind === 'revive') { t.hp = Math.max(1, Math.floor(t.maxHp * item.revive)); t.status = null; state.log.push(`{${ITEM_ICON[item.id]||"pacote"}} **${displayName(t)}** foi reanimado!`); }
  else if (item.kind === 'status') { t.status = null; t.sleepTurns = 0; state.log.push(`{${ITEM_ICON[item.id]||"pacote"}} **${displayName(t)}** está curado!`); }
  else if (item.kind === 'pp') { t.moves.forEach(m => { m.pp = Math.min(m.maxPp, m.pp + item.pp); }); state.log.push(`{${ITEM_ICON[item.id]||"pacote"}} Os golpes de **${displayName(t)}** recuperaram PP.`); }
  if (side.ai && side.items[item.id]) side.items[item.id]--;
}

function tryCapture(state, s, action, rng) {
  const item = ITEMS[action.item];
  const target = active(state, foeOf(s));
  state.used = state.used || [];
  state.used.push({ side: s, item: item.id });
  const { chance, shakes, caught } = captureChance(target, item, { turn: state.turn, catchMult: state.settings.catchMult, rng });
  state.lastCapture = { item: item.id, shakes, caught, chance };
  state.log.push(`{${ITEM_ICON[item.id]||"pacote"}} Você lançou uma **${item.name}**!`);
  if (caught) {
    state.log.push(`{brilho} ${'· '.repeat(3)}**Capturado!** ${displayName(target)} agora é seu!`);
    state.capture = { item: item.id };
    // capturar também ensina: quem enfrentou o primal ganha XP como se o tivesse derrotado
    if (state.settings.exp && !state.sides[s].ai) grantXp(state, s, target);
    finish(state, s, 'capture');
  } else {
    state.log.push(`${'· '.repeat(shakes)}{desmaio} Ah não! **${displayName(target)}** escapou da cápsula!`);
  }
}

function statusBlocked(state, me) {
  const n = displayName(me);
  if (me.status === 'sleep') {
    me.sleepTurns--;
    if (me.sleepTurns > 0) { state.log.push(`{st_sleep} **${n}** está dormindo profundamente.`); return true; }
    me.status = null; state.log.push(`{amanhecer} **${n}** acordou!`);
  }
  if (me.status === 'freeze') {
    if (Math.random() < 0.2) { me.status = null; state.log.push(`{st_freeze} **${n}** descongelou!`); }
    else { state.log.push(`{st_freeze} **${n}** está congelado e não pode se mover!`); return true; }
  }
  if (me.flinch) { state.log.push(`{alerta} **${n}** recuou e não conseguiu atacar!`); return true; }
  if (me.status === 'paralysis' && Math.random() < 0.25) { state.log.push(`{st_paralysis} **${n}** está paralisado e não consegue se mover!`); return true; }
  if (me.confusion > 0) {
    me.confusion--;
    if (me.confusion === 0) state.log.push(`{confuso} **${n}** não está mais confuso.`);
    else if (Math.random() < 0.33) {
      const dmg = Math.max(1, Math.floor(((2 * me.level / 5 + 2) * 40 * me.stats.atk / me.stats.def) / 50 + 2));
      me.hp = Math.max(0, me.hp - dmg);
      state.log.push(`{confuso} **${n}** está confuso e se feriu! (-${dmg} PV)`);
      return true;
    }
  }
  return false;
}

function applyStages(state, target, stats, who) {
  const parts = [];
  for (const [k, v] of Object.entries(stats)) {
    const before = target.stages[k];
    target.stages[k] = Math.max(-6, Math.min(6, before + v));
    const diff = target.stages[k] - before;
    if (diff === 0) parts.push(`${STAT_NAMES[k]} de **${displayName(target)}** não pode ${v > 0 ? 'subir' : 'cair'} mais`);
    else parts.push(`${STAT_NAMES[k]} de **${displayName(target)}** ${diff > 0 ? (diff > 1 ? 'subiu muito' : 'subiu') : diff < -1 ? 'caiu muito' : 'caiu'} ${diff > 0 ? '{sobe}' : '{desce}'}`);
  }
  if (parts.length) state.log.push(parts.join(' · ') + '.');
}

function applyStatus(state, target, status, fromMove) {
  if (target.hp <= 0) return false;
  if (target.status) { if (fromMove) state.log.push(`**${displayName(target)}** já está com outro estado.`); return false; }
  if (IMMUNE[status].some(t => target.types.includes(t))) { if (fromMove) state.log.push(`Não afeta **${displayName(target)}**...`); return false; }
  target.status = status;
  if (status === 'sleep') target.sleepTurns = 1 + Math.floor(Math.random() * 3) + 1;
  state.log.push(`{st_${status}} **${displayName(target)}** ficou ${STATUS[status].name.toLowerCase()}!`);
  return true;
}

function executeMove(state, s, index, rng, first) {
  const me = active(state, s);
  const foe = active(state, foeOf(s));
  if (statusBlocked(state, me)) return;
  if (me.hp <= 0) return;
  let move;
  if (index === -1 || !me.moves.some(m => m.pp > 0)) { move = STRUGGLE; state.log.push(`**${displayName(me)}** não tem mais PP!`); }
  else { const slot = me.moves[index]; slot.pp--; move = MOVES[slot.id]; }
  state.lastMove = { side: s, moveId: move.id, type: move.type };
  state.log.push(`${state.sides[s].ai && state.kind === 'wild' ? '' : ''}**${displayName(me)}** usou **${move.name}**!`);

  const selfTarget = move.cat === 'S' && (move.heal || move.stage?.who === 'self') && !move.status && !move.confuse;
  if (move.acc != null && !selfTarget) {
    const hitChance = move.acc / 100 * accMul(me.stages.acc - foe.stages.eva);
    if (rng() > hitChance) { state.log.push(`{fugir} Mas errou!`); return; }
  }
  if (foe.hp <= 0 && !selfTarget) { state.log.push('Mas não havia alvo...'); return; }

  if (move.cat === 'S') {
    if (move.heal) {
      const before = me.hp; me.hp = Math.min(me.maxHp, me.hp + Math.floor(me.maxHp * move.heal));
      state.log.push(me.hp > before ? `{cura} **${displayName(me)}** recuperou ${me.hp - before} PV.` : 'Os PV já estão cheios!');
    }
    if (move.stage) applyStages(state, move.stage.who === 'self' ? me : foe, move.stage.stats);
    if (move.status) applyStatus(state, foe, move.status[0], true);
    if (move.confuse) { if (foe.confusion > 0) state.log.push(`**${displayName(foe)}** já está confuso.`); else { foe.confusion = 2 + Math.floor(rng() * 3); state.log.push(`{confuso} **${displayName(foe)}** ficou confuso!`); } }
    return;
  }

  const eff = move.type === 'neutro' && move.id === 'esforco' ? 1 : effectiveness(move.type, foe.types);
  if (eff === 0) { state.log.push(`{imune} Não afeta **${displayName(foe)}**...`); return; }
  const hits = move.hits ? move.hits[0] + Math.floor(rng() * (move.hits[1] - move.hits[0] + 1)) : 1;
  let total = 0; let crits = 0; let n = 0;
  for (let h = 0; h < hits && foe.hp > 0; h++) {
    const crit = rng() < (move.crit ? 1 / 8 : 1 / 16);
    const physical = move.cat === 'F';
    const atkStage = crit ? Math.max(0, physical ? me.stages.atk : me.stages.spa) : physical ? me.stages.atk : me.stages.spa;
    const defStage = crit ? Math.min(0, physical ? foe.stages.def : foe.stages.spd) : physical ? foe.stages.def : foe.stages.spd;
    let A = (physical ? me.stats.atk : me.stats.spa) * stageMul(atkStage);
    const D = (physical ? foe.stats.def : foe.stats.spd) * stageMul(defStage);
    if (me.hunger < 15) A *= 0.9; // primal faminto rende menos
    let dmg = ((2 * me.level / 5 + 2) * move.power * A / D) / 50 + 2;
    if (me.types.includes(move.type)) dmg *= 1.5;
    dmg *= eff;
    if (crit) { dmg *= 1.5; crits++; }
    if (physical && me.status === 'burn') dmg *= 0.5;
    dmg *= 0.85 + rng() * 0.15;
    dmg = Math.max(1, Math.floor(dmg));
    // Laço afetivo: primal muito feliz pode aguentar um golpe fatal com 1 PV
    if (dmg >= foe.hp && foe.hp > 1 && foe.happiness >= 90 && !state.sides[foeOf(s)].ai && rng() < 0.15) {
      dmg = foe.hp - 1; state.log.push(`{coracao} **${displayName(foe)}** aguentou firme para não te decepcionar!`);
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    total += dmg; n++;
  }
  state.flash = foeOf(s);
  if (crits) state.log.push('{critico} Acerto crítico!');
  if (eff > 1) state.log.push('{eficaz} É super eficaz!');
  else if (eff < 1) state.log.push('{resistido} Não é muito eficaz...');
  state.log.push(`**${displayName(foe)}** sofreu ${total} de dano${n > 1 ? ` (${n} golpes)` : ''}.`);
  if (move.drain && total > 0) { const g = Math.max(1, Math.floor(total * move.drain)); me.hp = Math.min(me.maxHp, me.hp + g); state.log.push(`{dreno} **${displayName(me)}** drenou ${g} PV.`); }
  if (move.recoil && total > 0) { const r = Math.max(1, Math.floor(total * move.recoil)); me.hp = Math.max(0, me.hp - r); state.log.push(`{alerta} **${displayName(me)}** sofreu ${r} de dano de recuo.`); }
  if (move.heal && total > 0) { const g = Math.floor(me.maxHp * move.heal); me.hp = Math.min(me.maxHp, me.hp + g); }
  if (foe.hp > 0) {
    if (move.status && rng() * 100 < move.status[1]) applyStatus(state, foe, move.status[0], false);
    if (move.flinch && first && rng() < move.flinch) foe.flinch = true;
    if (move.confuse && foe.confusion === 0 && rng() * 100 < move.confuse) { foe.confusion = 2 + Math.floor(rng() * 3); state.log.push(`{confuso} **${displayName(foe)}** ficou confuso!`); }
    if (move.stage && move.stage.who === 'foe' && rng() * 100 < (move.stage.chance ?? 100)) applyStages(state, foe, move.stage.stats);
  }
  if (move.stage && move.stage.who === 'self' && me.hp > 0 && rng() * 100 < (move.stage.chance ?? 100)) applyStages(state, me, move.stage.stats);
}

function endOfTurn(state) {
  for (const s of [0, 1]) {
    const b = active(state, s);
    if (!b || b.hp <= 0) continue;
    if (b.status === 'burn') { const d = Math.max(1, Math.floor(b.maxHp / 16)); b.hp = Math.max(0, b.hp - d); state.log.push(`{st_burn} **${displayName(b)}** sofreu ${d} de dano da queimadura.`); }
    if (b.status === 'poison') { const d = Math.max(1, Math.floor(b.maxHp / 8)); b.hp = Math.max(0, b.hp - d); state.log.push(`{st_poison} **${displayName(b)}** sofreu ${d} de dano do veneno.`); }
  }
  checkFaints(state);
}

function checkFaints(state) {
  if (state.over) return;
  for (const s of [0, 1]) {
    const b = active(state, s);
    if (b && b.hp <= 0 && !b.faintLogged) {
      b.faintLogged = true;
      b.status = null;
      state.log.push(`{desmaio} **${displayName(b)}** desmaiou!`);
      if (state.settings.exp && !state.sides[foeOf(s)].ai) grantXp(state, foeOf(s), b);
    }
  }
  const lost = [0, 1].filter(s => alive(state.sides[s]).length === 0);
  if (lost.length === 2) return finish(state, 1, 'draw');
  if (lost.length === 1) return finish(state, foeOf(lost[0]), 'ko');
  for (const s of [0, 1]) {
    const b = active(state, s);
    if (b.hp <= 0) {
      if (state.sides[s].ai) { const idx = ai.chooseSwitch(state, s); doSwitch(state, s, idx, true); markFaced(state); }
      else state.needSwitch[s] = true;
    }
  }
}

function grantXp(state, s, fainted) {
  const side = state.sides[s];
  const participants = side.team.filter(b => fainted.facedBy.includes(b.uid) && b.hp > 0);
  if (!participants.length) return;
  const sp = SPECIES[fainted.speciesId];
  const base = battleXp(fainted.speciesId, fainted.level, state.settings.trainerBonus * state.settings.xpMult);
  for (const b of participants) {
    const happyBonus = b.happiness >= 80 ? 1.1 : 1;
    const hungry = b.hunger < 15 ? 0.5 : 1;
    const each = base * levelFactor(fainted.level, b.level) / participants.length;
    // nunca mais do que 2 níveis de uma vez (um primal fraco contra um muito forte não dispara de nível)
    gainXp(state, b, xpCap(b.speciesId, b.level, b.xp, Math.max(1, Math.floor(each * happyBonus * hungry))));
    // treino (pontos de esforço)
    let total = Object.values(b.training).reduce((a, v) => a + v, 0);
    for (const [k, v] of Object.entries(sp.yield)) {
      const add = Math.min(v, 252 - (b.training[k] || 0), 510 - total);
      if (add > 0) { b.training[k] = (b.training[k] || 0) + add; total += add; }
    }
  }
}

// XP por derrotar (ou capturar) um primal: raridade e nível do adversário, vezes o bônus do tipo de batalha.
function battleXp(speciesId, foeLevel, mult = 1) {
  // o bônus (1 + nível/40) compensa a curva de XP, que cresce rápido nos níveis altos
  return SPECIES[speciesId].xp * foeLevel / 4.5 * (1 + foeLevel / 40) * mult;
}
// Limite de XP de uma vez: o suficiente para subir no máximo MAX_LEVELS_AT_ONCE níveis.
const MAX_LEVELS_AT_ONCE = 2;
function xpCap(speciesId, level, xp, amount) {
  const top = xpForLevel(SPECIES[speciesId].growth, Math.min(MAX_LEVEL, level + MAX_LEVELS_AT_ONCE));
  return Math.max(0, Math.min(amount, top - xp));
}

// Vencer um adversário de nível mais alto rende mais; um bem mais fraco rende menos.
function levelFactor(foeLevel, myLevel) {
  const f = Math.pow((2 * foeLevel + 10) / (foeLevel + myLevel + 10), 1.5);
  return Math.min(2, Math.max(0.4, f));
}

function gainXp(state, b, amount) {
  if (b.level >= MAX_LEVEL || amount <= 0) return;
  b.xp += amount; b.xpGained += amount;
  state.log.push(`{xp} **${displayName(b)}** ganhou ${amount} XP.`);
  const growth = SPECIES[b.speciesId].growth;
  while (b.level < MAX_LEVEL && b.xp >= xpForLevel(growth, b.level + 1)) {
    b.level++; b.levelUps++;
    const old = b.stats; b.stats = calcStats(b.speciesId, b.level, b.genes, b.training, b.nature);
    b.hp = Math.min(b.stats.hp, b.hp + (b.stats.hp - old.hp)); b.maxHp = b.stats.hp;
    state.log.push(`{sobe} **${displayName(b)}** subiu para o nível **${b.level}**!`);
    for (const mid of movesLearnedAt(b.speciesId, b.level)) {
      if (b.moves.some(m => m.id === mid)) continue;
      if (b.moves.length < 4) { b.moves.push({ id: mid, pp: MOVES[mid].pp, maxPp: MOVES[mid].pp }); state.log.push(`{codex} **${displayName(b)}** aprendeu **${MOVES[mid].name}**!`); }
      else if (!b.newMoves.includes(mid)) { b.newMoves.push(mid); state.log.push(`{codex} **${displayName(b)}** quer aprender **${MOVES[mid].name}** (veja na ficha do primal).`); }
    }
  }
}

function finish(state, winner, reason) {
  state.over = true;
  state.winner = winner;
  state.endReason = reason;
  state.needSwitch = [false, false];
  if (reason === 'ko' || reason === 'draw') state.log.push(winner === 0 ? '{trofeu} **Vitória!**' : '{desmaio} **Derrota...** Todos os seus primais desmaiaram.');
}

// Evoluções pendentes após a batalha (nível)
const pendingEvolutions = side => side.team.filter(b => b.levelUps > 0).map(b => ({ uid: b.uid, to: evolutionFor(b.speciesId, { level: b.level }) })).filter(e => e.to);

module.exports = { makeBattler, createBattle, submit, ready, autoAI, resolveTurn, validate, active, alive, displayName, stageMul, gainXp, battleXp, levelFactor, xpCap, pendingEvolutions, foeOf };
