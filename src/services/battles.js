'use strict';
// Ponte entre o motor de batalha e o Discord: criação, renderização, ações e recompensas.
const crypto = require('node:crypto');
const Battle = require('../models/Battle');
const Creature = require('../models/Creature');
const Spawn = require('../models/Spawn');
const B = require('../engine/battle');
const { SPECIES, LEGEND, RARITY } = require('../data/species');
const { MOVES } = require('../data/moves');
const { ITEMS } = require('../data/items');
const { ZONE, ALL_ARENAS, regionOf, REGION_LIST, cityOf, levelCap } = require('../data/world');
const { effectiveness, TYPES } = require('../data/types');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, fx, typeE, typesE, itemE } = require('../util/emojis');
const { withLock } = require('../util/locks');
const { fmt } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('./guilds');
const trainers = require('./trainers');
const creatures = require('./creatures');
const { log } = require('./logger');
const { isSleeping } = require('../engine/care');

const newId = () => crypto.randomBytes(6).toString('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// pausa entre a ação do primeiro lado e a do segundo, para o turno ser lido em duas partes
const FRAME_MS = Number(process.env.BATTLE_FRAME_MS ?? 1300);

// Bônus de XP por tipo de batalha: selvagem 1×, treinadores 1,5×, Torre 1,5×, ginásio 1,75× e Liga 2×.
function battleBonus(kind, ctx = {}) {
  if (kind !== 'npc') return 1;
  if (ctx.leagueStep != null) return 2;
  if (ctx.arenaId) return 1.75;
  return 1.5;
}
const BATTLE_ITEMS = ['pocao', 'super_pocao', 'hiper_pocao', 'pocao_maxima', 'reviver', 'reviver_max', 'antidoto', 'pomada', 'relaxante', 'sino', 'aquecedor', 'cura_total', 'elixir'];

async function activeBattleOf(guildId, userId) {
  return Battle.findOne({ guildId, users: userId, active: true });
}

// Sai de uma batalha selvagem em andamento (o jogador foi enfrentar outro primal): o selvagem é liberado,
// os primais guardam o PV/XP que tinham e a mensagem antiga mostra que a batalha acabou.
async function leaveWild(doc, client) {
  const st = doc.state;
  st.over = true; st.winner = null; st.endReason = 'run';
  st.log = [...(st.log || []).slice(-6), '{fugir} Você deixou esta batalha para enfrentar outro primal.'];
  const res = await Battle.updateOne({ _id: doc._id, active: true }, { $set: { active: false, state: st, updatedAt: new Date() } });
  if (!res.modifiedCount) return;
  doc.active = false;
  const mine = st.sides[0].team;
  const docs = await Creature.find({ _id: { $in: mine.map(b => b.cid).filter(Boolean) }, ownerId: doc.users[0] });
  for (const c of docs) {
    const b = mine.find(x => x.cid === String(c._id));
    if (!b) continue;
    creatures.syncFromBattler(c, b);
    creatures.refreshCare(c);
    await c.save();
  }
  if (doc.context?.spawnId) {
    const sp = await Spawn.findOneAndUpdate({ _id: doc.context.spawnId, lockedBy: doc.users[0] }, { lockedBy: null, lockedUntil: null }, { new: true }).catch(() => null);
    if (sp && client) require('./spawner').refreshSpawnMessage(client, sp).catch(() => {});
  }
  if (client && doc.channelId && doc.messageId) await editPublic(client, doc, await renderPayload(doc)).catch(() => {});
}

async function ensureFree(i) {
  let existing = await activeBattleOf(i.guildId, i.user.id);
  // batalha selvagem não prende o jogador: começar outra encerra a anterior (como fugir)
  if (existing && existing.kind === 'wild') {
    await leaveWild(existing, i.client);
    existing = await activeBattleOf(i.guildId, i.user.id);
  }
  if (existing) {
    throw new UserError('Você já está em uma batalha. Use **/jogar → Retomar batalha** para continuar ou desistir dela.', { title: 'Batalha em andamento', icon: 'batalha' });
  }
}

// Equipe de combate a partir da equipe do jogador
async function playerTeam(i, { levelOverride } = {}) {
  const list = (await creatures.party(i.guildId, i.user.id)).filter(c => !c.isEgg);
  for (const c of list) creatures.refreshCare(c);
  const usable = list.filter(c => c.hp > 0 && !isSleeping(c.care));
  if (!usable.length) throw new UserError('Nenhum primal da sua equipe pode lutar agora (desmaiados ou dormindo). Use o **Centro de Cura** da central (**/jogar**) para curá-los.', { title: 'Equipe indisponível', icon: 'cura' });
  // primais dormindo ficam fora da batalha
  return list.filter(c => !isSleeping(c.care)).map(c => B.makeBattler(c.toObject(), { levelOverride }));
}

async function create(i, { kind, foe, context = {}, zone, settingsExtra = {} }) {
  const cfg = await getConfig(i.guildId);
  const t = await trainers.requireTrainer(i);
  const team = await playerTeam(i);
  const state = B.createBattle({
    id: newId(), kind,
    sides: [
      { id: i.user.id, name: t.name, team, avatar: t.look },
      { id: foe.id || 'npc', name: foe.name, ai: true, title: foe.title, team: foe.team.map(c => B.makeBattler(c, { fullHeal: true })), items: foe.items || {} }
    ],
    settings: { xpMult: cfg.economy.xpMult, catchMult: cfg.economy.catchMult, trainerBonus: battleBonus(kind, context), elite: !!(context.arenaId || context.leagueStep != null), ...settingsExtra },
    meta: { zone }
  });
  // códex: visto
  trainers.seen(t, state.sides[1].team[state.sides[1].active].speciesId);
  await t.save();
  const doc = await Battle.create({ _id: state.id, guildId: i.guildId, kind, users: [i.user.id], channelId: i.channelId, context: { zone, ...context }, state });
  return doc;
}

const startWild = (i, { creature, zone, spawnId = null, source = 'explore' }) =>
  create(i, { kind: 'wild', foe: { name: 'Selvagem', team: [creature] }, zone, context: { spawnId, source } });

const startNpc = (i, { npc, zone, context }) =>
  create(i, { kind: 'npc', foe: { name: npc.name, title: npc.title, team: npc.team, items: npc.items }, zone, context: { ...context, npcMoney: npc.money, npcName: npc.name } });

async function save(doc) {
  doc.markModified('state');
  doc.markModified('context');
  doc.updatedAt = new Date();
  await doc.save();
}

// ── Renderização ──
function hpText(b) { return `${b.hp}/${b.maxHp} PV`; }

function moveButton(id, me, foe, idx, disabled) {
  const slot = me.moves[idx];
  if (!slot) return null;
  const mv = MOVES[slot.id];
  const eff = mv.cat !== 'S' ? effectiveness(mv.type, foe.types) : 1;
  const style = slot.pp <= 0 ? 'secondary' : eff > 1 ? 'success' : 'primary';
  return ui.btn(`${id}:mv:${idx}`, `${mv.name} · ${TYPES[mv.type].name} ${slot.pp}/${slot.maxPp}`, { style, icon: `t_${mv.type}`, disabled: disabled || slot.pp <= 0 });
}

const CAT_NAME = { F: 'Físico', E: 'Especial', S: 'Status' };
function effLabel(eff) {
  if (eff === 0) return 'sem efeito';
  if (eff > 1) return '**super efetivo**';
  if (eff < 1) return 'pouco efetivo';
  return 'efeito normal';
}
// Lista dos golpes com elemento, categoria, poder e efetividade contra o oponente atual
function movesInfo(me, foe) {
  return me.moves.map(slot => {
    const mv = MOVES[slot.id];
    const parts = [TYPES[mv.type].name, CAT_NAME[mv.cat] || mv.cat];
    if (mv.power) parts.push(`Poder ${mv.power}`);
    if (mv.cat !== 'S') parts.push(effLabel(effectiveness(mv.type, foe.types)));
    return `-# ${typeE(mv.type)} **${mv.name}** · ${parts.join(' · ')}`;
  }).join('\n');
}

const rarityOf = b => { const r = SPECIES[b.speciesId].rarity; return `${e(`r_${r}`)} ${RARITY[r].name}`; };
// Uma linha por primal: nome, nível, elementos e raridade
const whoLine = (label, b, hp = null) => `${label} **${B.displayName(b)}** Nv. ${b.level}${hp ? ` • ${hp}` : ''}\n-# ${typesE(b.types, true)} • ${rarityOf(b)}`;

// controles de quem está jogando (side s)
function controls(doc, s, view = 'main', owner = doc.users[s], prefix = 'act') {
  const st = doc.state;
  const side = st.sides[s];
  const me = side.team[side.active];
  const foe = st.sides[1 - s].team[st.sides[1 - s].active];
  const base = `b:${prefix}:${owner}:${doc._id}`;
  if (st.over) return [];
  const waiting = !!st.pending[s];
  if (st.needSwitch[s] || view === 'switch') {
    const opts = side.team.map((b, idx) => ({ b, idx })).filter(x => x.b.hp > 0 && (x.idx !== side.active || st.needSwitch[s]))
      .map(x => ({ label: `${B.displayName(x.b)} • Nv. ${x.b.level}`, value: String(x.idx), description: `${hpText(x.b)}${x.b.status ? ' • com estado alterado' : ''}`, icon: `t_${x.b.types[0]}` }));
    return [
      ui.text(st.needSwitch[s] ? `${e('troca')} **Escolha quem vai entrar em campo:**` : `${e('troca')} **Trocar de primal**`),
      ui.select(`${base}:sw`, 'Escolha um primal', opts),
      st.needSwitch[s] ? null : ui.row(ui.btn(`${base}:view:main`, 'Voltar', { icon: 'voltar' }))
    ];
  }
  if (waiting) return [ui.text(`${e('ampulheta')} Ação escolhida! Aguardando o oponente...`)];
  if (view === 'bag') {
    return [{ needsTrainer: true, build: t => {
      const opts = BATTLE_ITEMS.filter(id => trainers.itemCount(t, id) > 0).map(id => ({ label: `${ITEMS[id].name} ×${trainers.itemCount(t, id)}`, value: id, description: ITEMS[id].desc, icon: undefined }));
      return [
        ui.text(`${e('mochila')} **Mochila** — escolha um item para usar em **${B.displayName(me)}** (ou no primal indicado).`),
        opts.length ? ui.select(`${base}:item`, 'Escolha o item', opts) : ui.text('-# Você não tem itens de batalha. Compre na **Loja** da central.'),
        ui.row(ui.btn(`${base}:view:main`, 'Voltar', { icon: 'voltar' }))
      ];
    } }];
  }
  if (view === 'capture') {
    return [{ needsTrainer: true, build: t => {
      const opts = Object.values(ITEMS).filter(it => it.kind === 'capsula' && trainers.itemCount(t, it.id) > 0)
        .map(it => ({ label: `${it.name} ×${trainers.itemCount(t, it.id)}`, value: it.id, description: it.desc }));
      return [
        ui.text(`${e('capsula')} **Lançar cápsula** — enfraqueça e cause estados para aumentar a chance!`),
        opts.length ? ui.select(`${base}:cap`, 'Escolha a cápsula', opts) : ui.text('-# Você não tem cápsulas. Compre na **Loja** da central.'),
        ui.row(ui.btn(`${base}:view:main`, 'Voltar', { icon: 'voltar' }))
      ];
    } }];
  }
  if (view === 'target') {
    return []; // tratado no handler de item (seleção de alvo)
  }
  const noPp = !me.moves.some(m => m.pp > 0);
  const moveRow = noPp ? ui.row(ui.btn(`${base}:mv:-1`, 'Esforço Final', { style: 'danger', icon: 'espada' })) : ui.row(...[0, 1, 2, 3].map(idx => moveButton(base, me, foe, idx)));
  const info = noPp ? null : ui.text(movesInfo(me, foe));
  const actions = [ui.btn(`${base}:view:bag`, 'Mochila', { icon: 'mochila', disabled: !st.settings.allowItems }), ui.btn(`${base}:view:switch`, 'Trocar', { icon: 'troca', disabled: B.alive(side).length < 2 })];
  if (st.settings.allowCapture) actions.push(ui.btn(`${base}:view:capture`, 'Capturar', { style: 'success', icon: 'capsula' }));
  actions.push(st.kind === 'wild' ? ui.btn(`${base}:run`, 'Fugir', { style: 'danger', icon: 'fugir' }) : ui.btn(`${base}:ff`, 'Desistir', { style: 'danger', icon: 'bandeira' }));
  return [info, moveRow, ui.row(...actions)];
}

async function resolveControls(items, t) {
  const out = [];
  for (const x of items) {
    if (x && x.needsTrainer) out.push(...x.build(t));
    else out.push(x);
  }
  return out;
}

function headline(doc) {
  const st = doc.state;
  const ctx = doc.context || {};
  if (st.kind === 'pvp') return { icon: 'batalha', title: `${st.sides[0].name} vs ${st.sides[1].name}`, sub: 'Batalha PvP' };
  if (ctx.arenaId) { const a = ALL_ARENAS.find(x => x.id === ctx.arenaId); return { icon: 'arena', title: `Ginásio — ${a.leader}`, sub: `${a.title} • Insígnia em jogo: ${a.badge}` }; }
  if (ctx.leagueStep != null) { const l = regionOf(ctx.region).league[ctx.leagueStep]; return { icon: 'liga', title: `Liga — ${l.leader}`, sub: `${l.title} • Desafio ${ctx.leagueStep + 1}/5` }; }
  if (ctx.towerFloor) return { icon: 'castelo', title: `Torre Primal — andar ${ctx.towerFloor}`, sub: st.sides[1].name };
  if (st.kind === 'npc') return { icon: 'batalha', title: `Batalha contra ${st.sides[1].name}`, sub: ZONE[ctx.zone]?.name };
  const foe = st.sides[1].team[0];
  return { icon: 'mapa', title: `${SPECIES[foe.speciesId].name} selvagem`, sub: `${ZONE[ctx.zone]?.name || 'Natureza'}${foe.shiny ? ' • Brilhante!' : ''}` };
}

async function renderPayload(doc, { viewerSide = 0, view = 'main', ephemeralControls = false, extra = [], frame = false } = {}) {
  const st = doc.state;
  const cfg = await getConfig(doc.guildId);
  const h = headline(doc);
  const img = await cards.battleScene(st, { zone: doc.context?.zone, arts: artMap(cfg), heading: st.kind === 'pvp' ? 'BATALHA PVP' : ZONE[doc.context?.zone]?.name?.toUpperCase() });
  const me = st.sides[viewerSide].team[st.sides[viewerSide].active];
  const foe = st.sides[1 - viewerSide].team[st.sides[1 - viewerSide].active];
  const logText = st.log.slice(-9).map(l => fx(l)).join('\n') || '...';
  let ctrls = [];
  if (frame) {
    ctrls = [ui.text(`-# ${e('ampulheta')} Resolvendo o turno...`)];
  } else if (st.kind === 'pvp') {
    if (!st.over) ctrls = [ui.row(ui.btn(`b:pvp:0:${doc._id}`, 'Escolher ação', { style: 'primary', icon: 'batalha' }), ui.btn(`b:pvpff:0:${doc._id}`, 'Desistir', { style: 'danger', icon: 'bandeira' }))];
  } else {
    const t = await trainers.get(doc.guildId, doc.users[0]);
    ctrls = await resolveControls(controls(doc, 0, view), t);
  }
  let status;
  if (st.kind === 'pvp') {
    const [a, b] = st.sides.map(s => s.team[s.active]);
    status = [
      whoLine(`${e('perfil')} ${st.sides[0].name}:`, a, `${Math.round((a.hp / a.maxHp) * 100)}% PV`),
      whoLine(`${e('perfil')} ${st.sides[1].name}:`, b, `${Math.round((b.hp / b.maxHp) * 100)}% PV`),
      st.over || frame ? null : `-# ${e('ampulheta')} ${st.sides.map((s, idx) => `${s.name}: ${st.pending[idx] ? 'pronto' : st.needSwitch[idx] ? 'escolhendo substituto' : 'escolhendo'}`).join(' • ')}`
    ].filter(Boolean).join('\n');
  } else {
    status = [whoLine(`${e('alvo')} Oponente:`, foe), whoLine(`${e('batalha')} Seu primal:`, me, hpText(me))].join('\n');
  }
  const body = [
    ui.header(h.icon, h.title, h.sub),
    ui.gallery('batalha.png'),
    ui.text(logText),
    ui.sep(),
    ui.text(status),
    ...extra,
    ...ctrls
  ];
  return ui.view(ui.container(body), { files: [ui.file(img, 'batalha.png')] });
}

// ── Ações ──
async function loadFor(i, battleId) {
  const doc = await Battle.findById(battleId);
  // clique atrasado (toque duplo, ou o botão antigo enquanto o turno ainda aparecia): a batalha acabou de
  // terminar e a mensagem já mostra o resultado, então o clique é ignorado em vez de virar um erro
  if (doc && !doc.active && doc.users.includes(i.user.id) && Date.now() - new Date(doc.updatedAt).getTime() < 120_000) return { stale: true };
  if (!doc || !doc.active) throw new UserError('Esta batalha já terminou ou expirou.', { icon: 'relogio' });
  const side = doc.users.indexOf(i.user.id);
  if (side < 0) throw new UserError('Você não participa desta batalha.', { icon: 'cadeado' });
  return { doc, side };
}

// Verifica se a aparição ainda está reservada para este jogador
async function spawnStillValid(doc) {
  if (!doc.context?.spawnId) return true;
  const sp = await Spawn.findById(doc.context.spawnId);
  return sp && sp.status === 'active' && sp.lockedBy === doc.users[0];
}

// Cópia da batalha no meio do turno (quadro devolvido por B.resolveTurn), só para desenhar
function frameDoc(doc, fr) {
  const st = doc.state;
  return {
    _id: doc._id, guildId: doc.guildId, kind: doc.kind, users: doc.users, context: doc.context, channelId: doc.channelId, messageId: doc.messageId,
    state: { ...st, sides: fr.sides, flash: fr.flash, lastMove: fr.lastMove, log: st.log.slice(0, fr.logLen), turn: st.turn - 1, over: false, pending: [null, null], needSwitch: [false, false] }
  };
}

// Mostra o turno em partes: primeiro a ação de quem agiu antes, depois a do outro (o estado final vem a seguir)
async function playFrames(show, doc, frames) {
  for (const fr of frames || []) {
    try { await show(await renderPayload(frameDoc(doc, fr), { frame: true })); } catch (err) { console.error('[Batalha] Quadro do turno falhou:', err.message); return; }
    await sleep(FRAME_MS);
  }
}

async function act(i, battleId, action, arg, client) {
  const { doc, side, stale } = await loadFor(i, battleId);
  if (stale) return;
  const st = doc.state;
  if (doc.kind === 'pvp') throw new UserError('Use o botão **Escolher ação** da batalha.');
  // terminou mas não foi encerrada (falha no meio do encerramento): encerra agora
  if (st.over) return finish(i, doc, client);
  if (action === 'view') return ui.send(i, await renderPayload(doc, { view: arg }));
  if (!(await spawnStillValid(doc))) {
    st.over = true; st.endReason = 'run'; st.log = ['O primal selvagem fugiu para longe...'];
    return finish(i, doc, client);
  }
  const t = await trainers.requireTrainer(i);
  let a;
  if (action === 'mv') a = { type: 'move', index: Number(arg) };
  else if (action === 'sw') a = { type: 'switch', index: Number(i.values?.[0] ?? arg) };
  else if (action === 'run') a = { type: 'run' };
  else if (action === 'ff') a = { type: 'forfeit' };
  else if (action === 'cap') {
    const item = i.values?.[0] ?? arg;
    trainers.takeItem(t, item);
    a = { type: 'capture', item };
  } else if (action === 'item' || action === 'itemt') {
    const item = action === 'item' ? i.values?.[0] : arg;
    const target = action === 'itemt' ? Number(i.values?.[0]) : null;
    const it = ITEMS[item];
    if (!it) throw new UserError('Item inválido.');
    // revive e itens de PP/estado podem mirar outro primal: pergunta o alvo
    if (target == null && (it.kind === 'revive' || st.sides[side].team.length > 1)) {
      const opts = st.sides[side].team.map((b, idx) => ({ b, idx }))
        .filter(x => (it.kind === 'revive' ? x.b.hp <= 0 : x.b.hp > 0))
        .map(x => ({ label: `${B.displayName(x.b)} • Nv. ${x.b.level}`, value: String(x.idx), description: hpText(x.b) }));
      const extra = [ui.text(`${itemE(item)} **${it.name}** — em qual primal usar?`), ui.select(`b:act:${i.user.id}:${doc._id}:itemt:${item}`, 'Escolha o alvo', opts), ui.row(ui.btn(`b:act:${i.user.id}:${doc._id}:view:main`, 'Voltar', { icon: 'voltar' }))];
      const payload = await renderPayload(doc, { view: 'none', extra });
      return ui.send(i, payload);
    }
    a = { type: 'item', item, target: target ?? st.sides[side].active };
    try { B.validate(st, side, a); } catch (err) { throw new UserError(err.message, { icon: 'mochila' }); }
    trainers.takeItem(t, item);
  } else throw new UserError('Ação desconhecida.');

  try { B.submit(st, side, a); } catch (err) { throw new UserError(err.message); }
  await t.save();
  B.autoAI(st);
  const frames = B.ready(st) ? B.resolveTurn(st) : [];
  // registra no códex o oponente que entrou
  const foe = st.sides[1].team[st.sides[1].active];
  if (foe) { trainers.seen(t, foe.speciesId); await t.save(); }
  await save(doc);
  await playFrames(p => ui.send(i, p), doc, frames);
  if (st.over) return finish(i, doc, client);
  return ui.send(i, await renderPayload(doc));
}

// ── PvP ──
// PvP terminado mas ainda marcado como ativo (o encerramento falhou no meio): encerra e avisa
async function pvpGuard(doc, client) {
  if (!doc.state.over) return;
  await finishPvp(client, doc);
  throw new UserError('Esta batalha já terminou.', { icon: 'trofeu' });
}

async function pvpMenu(i, battleId, client) {
  const { doc, side, stale } = await loadFor(i, battleId);
  if (stale) return;
  await pvpGuard(doc, client);
  const payload = await pvpControls(doc, side, 'main');
  return i.followUp({ ...payload, flags: ui.V2 | ui.EPHEMERAL });
}

async function pvpControls(doc, side, view = 'main', note) {
  const st = doc.state;
  const me = st.sides[side].team[st.sides[side].active];
  const foe = st.sides[1 - side].team[st.sides[1 - side].active];
  const items = controls(doc, side, view, doc.users[side], 'pact');
  const body = [
    ui.header('batalha', 'Sua jogada', `Turno ${st.turn}`),
    ui.text(`${typeE(me.types[0])} **${B.displayName(me)}** Nv. ${me.level} — ${hpText(me)}\n${typeE(foe.types[0])} Oponente: **${B.displayName(foe)}** Nv. ${foe.level} — ${Math.round((foe.hp / foe.maxHp) * 100)}% PV`),
    note ? ui.text(note) : null,
    ui.sep(),
    ...items.filter(x => !x?.needsTrainer)
  ];
  return ui.view(ui.container(body), { ephemeral: true });
}

// Os dois jogadores mexem na mesma batalha: a trava por batalha impede que um clique apague a ação do outro.
const pvpAct = (i, battleId, action, arg, client) => withLock(`battle:${battleId}`, () => pvpActLocked(i, battleId, action, arg, client));

async function pvpActLocked(i, battleId, action, arg, client) {
  const { doc, side, stale } = await loadFor(i, battleId);
  if (stale) return;
  const st = doc.state;
  await pvpGuard(doc, client);
  if (action === 'view') return ui.send(i, await pvpControls(doc, side, arg));
  let a;
  if (action === 'mv') a = { type: 'move', index: Number(arg) };
  else if (action === 'sw') a = { type: 'switch', index: Number(i.values?.[0]) };
  else if (action === 'ff') a = { type: 'forfeit' };
  else throw new UserError('Ação indisponível no PvP.');
  if (st.pending[side] && !st.needSwitch[side]) throw new UserError('Você já escolheu sua ação neste turno.');
  try { B.submit(st, side, a); } catch (err) { throw new UserError(err.message); }
  let frames = [];
  if (a.type === 'forfeit') { st.log = [`${e('bandeira')} **${st.sides[side].name}** desistiu.`]; st.over = true; st.winner = 1 - side; st.endReason = 'forfeit'; }
  else if (B.ready(st)) frames = B.resolveTurn(st);
  await save(doc);
  const note = st.over ? `${e('trofeu')} A batalha terminou!` : st.pending[side] ? `${e('ok')} Ação registrada. Aguardando o oponente...` : frames.length || a.type !== 'switch' ? `${e('ok')} Turno resolvido! Escolha a próxima ação.` : `${e('ok')} Pronto!`;
  await ui.send(i, await pvpControls(doc, side, 'main', note)).catch(err => console.error('[PvP] Falha ao responder:', err.message));
  await playFrames(p => editPublic(client, doc, p), doc, frames);
  if (st.over) return finishPvp(client, doc);
  return refreshPublic(client, doc);
}

const pvpForfeit = (i, battleId, client) => withLock(`battle:${battleId}`, () => pvpForfeitLocked(i, battleId, client));
async function pvpForfeitLocked(i, battleId, client) {
  const { doc, side, stale } = await loadFor(i, battleId);
  if (stale) return;
  const st = doc.state;
  await pvpGuard(doc, client);
  st.over = true; st.winner = 1 - side; st.endReason = 'forfeit';
  st.log = [`{bandeira} **${st.sides[side].name}** desistiu da batalha.`];
  await save(doc);
  await i.followUp(ui.errorView('Você desistiu', 'A vitória foi para o oponente.', 'bandeira'));
  return finishPvp(client, doc);
}

async function editPublic(client, doc, payload) {
  const channel = await client.channels.fetch(doc.channelId);
  const msg = await channel.messages.fetch(doc.messageId);
  await msg.edit({ components: payload.components, files: payload.files, attachments: [], flags: ui.V2, allowedMentions: { parse: [] } });
}

async function refreshPublic(client, doc, extra = []) {
  try { await editPublic(client, doc, await renderPayload(doc, { extra })); } catch (err) { console.error('[PvP] Falha ao atualizar mensagem:', err.message); }
}

// XP do PvP: cada primal ganha pelos adversários que enfrentou, pelo nível real deles (não o normalizado).
// Vencedor 1,5×, perdedor 0,6×. Desistência logo no começo não rende XP (evita farm entre amigos).
async function pvpXp(client, doc) {
  const st = doc.state;
  if (st.endReason === 'forfeit' && st.turn <= 3) return [];
  const cfg = await getConfig(doc.guildId);
  const progress = require('./progress');
  const lines = [];
  for (const s of [0, 1]) {
    const mine = st.sides[s].team;
    const foes = st.sides[1 - s].team;
    const won = st.winner === s && st.endReason !== 'draw';
    if (st.endReason === 'forfeit' && !won) continue;
    const t = await trainers.get(doc.guildId, doc.users[s]);
    if (!t) continue;
    const docs = await Creature.find({ _id: { $in: mine.map(b => b.cid).filter(Boolean) }, ownerId: doc.users[s] });
    for (const c of docs) {
      const b = mine.find(x => x.cid === String(c._id));
      const faced = foes.filter(f => (f.facedBy || []).includes(b.uid));
      if (!faced.length) continue;
      const mult = (won ? 1.5 : 0.6) * cfg.economy.xpMult;
      const raw = Math.max(1, Math.floor(faced.reduce((a, f) => {
        const lvl = f.baseLevel || f.level;
        return a + B.battleXp(f.speciesId, lvl, mult) * B.levelFactor(lvl, c.level);
      }, 0)));
      const xp = B.xpCap(c.speciesId, c.level, c.xp, raw);
      if (xp <= 0) continue;
      const name = creatures.nameOf(c);
      const before = c.level;
      const r = await progress.grantXp(c, t, xp, { arts: artMap(cfg), client, guildId: doc.guildId });
      await c.save();
      // resumo em uma linha (níveis e golpes), mais a evolução se houver
      const learned = r.lines.filter(l => /aprendeu|quer aprender/.test(l)).length;
      const extra = r.lines.filter(l => /evoluiu/.test(l));
      lines.push(`${e('xp')} **${name}** (${st.sides[s].name}) ganhou **${fmt(xp)} XP**${c.level > before ? ` e foi do Nv. ${before} ao **Nv. ${c.level}**` : ''}${learned ? ` • ${learned} golpe(s) novo(s)` : ''}.`, ...extra);
    }
    await t.save();
  }
  return lines;
}

async function finishPvp(client, doc) {
  const st = doc.state;
  // só um encerramento por batalha, mesmo com cliques simultâneos
  const res = await Battle.updateOne({ _id: doc._id, active: true }, { $set: { active: false, state: st, updatedAt: new Date() } });
  doc.active = false;
  if (!res.modifiedCount) return;
  const winner = st.winner; const loser = 1 - winner;
  const tw = await trainers.get(doc.guildId, doc.users[winner]);
  const tl = await trainers.get(doc.guildId, doc.users[loser]);
  if (tw) { tw.stats.pvpWins++; await tw.save(); }
  if (tl) { tl.stats.pvpLosses++; await tl.save(); }
  st.log.push(`{trofeu} **${st.sides[winner].name}** venceu a batalha!`);
  const xpLines = await pvpXp(client, doc).catch(err => { console.error('[PvP] XP falhou:', err.message); return []; });
  await refreshPublic(client, doc, [ui.sep(), ui.text([`### ${e('trofeu')} Vencedor: <@${doc.users[winner]}>`, ...xpLines.map(l => fx(l))].join('\n'))]);
  log(client, doc.guildId, 'batalha', 'Batalha PvP encerrada', [`${e('trofeu')} Vencedor: <@${doc.users[winner]}>`, `${e('desmaio')} Derrotado: <@${doc.users[loser]}>`, `Motivo: ${st.endReason === 'forfeit' ? 'desistência' : 'nocaute'} • ${st.turn - 1} turnos`]);
}

// ── Fim de batalha (jogador vs IA) ──
async function finish(i, doc, client) {
  const st = doc.state;
  doc.active = false;
  const cfg = await getConfig(doc.guildId);
  const t = await trainers.requireTrainer(i);
  const ctx = doc.context || {};
  const lines = [];
  const files = [];
  const mine = st.sides[0].team;
  const won = st.winner === 0 && ['ko', 'forfeit'].includes(st.endReason);

  // sincroniza os primais do jogador
  const docs = await Creature.find({ _id: { $in: mine.map(b => b.cid).filter(Boolean) } });
  const evolutions = [];
  for (const c of docs) {
    const b = mine.find(x => x.cid === String(c._id));
    if (!b) continue;
    const prevLevel = c.level;
    creatures.syncFromBattler(c, b);
    creatures.refreshCare(c);
    if (b.facedBy !== undefined && st.sides[1].team.some(f => f.facedBy.includes(b.uid))) {
      c.care.energy = Math.max(0, c.care.energy - 6); c.care.hunger = Math.max(0, c.care.hunger - 4);
      if (won) { c.record.wins++; c.care.happiness = Math.min(100, c.care.happiness + 2); } else if (st.endReason === 'ko') c.record.losses++;
    }
    if (b.xpGained > 0) lines.push(`${e('xp')} **${creatures.nameOf(c)}** ganhou **${fmt(b.xpGained)} XP**${st.settings.trainerBonus > 1 ? ` (bônus de ${String(st.settings.trainerBonus).replace('.', ',')}× pelo tipo de batalha)` : ''}.`);
    if (c.level > prevLevel) {
      lines.push(`${e('sobe')} **${creatures.nameOf(c)}** chegou ao nível **${c.level}**.`);
      const to = creatures.canEvolveByLevel(c);
      if (to) evolutions.push({ c, to });
    }
    c.markModified('care');
  }
  for (const { c, to } of evolutions) {
    const from = c.speciesId;
    creatures.evolve(c, to);
    trainers.caught(t, to);
    t.stats.evolutions++;
    lines.push(`${e('magia')} **${c.nickname || SPECIES[from].name}** evoluiu para **${SPECIES[to].name}**!`);
    files.push(ui.file(await cards.evolutionCard(from, to, { shiny: c.shiny, name: c.nickname || SPECIES[from].name, art: artMap(cfg) }), `evolucao-${files.length}.png`));
    log(client, doc.guildId, 'evolucao', 'Evolução', [`<@${t.userId}>: **${SPECIES[from].name}** evoluiu para **${SPECIES[to].name}**`]);
  }
  await Promise.all(docs.map(c => c.save()));

  // captura
  if (st.endReason === 'capture') {
    const w = st.sides[1].team[0];
    const created = await creatures.give(doc.guildId, t.userId, { speciesId: w.speciesId, level: w.level, xp: w.xp, nature: w.nature, gender: w.gender, shiny: w.shiny, genes: w.genes, training: {}, moves: w.moves, hp: w.hp, status: w.status }, { caughtWith: st.capture.item, zone: ctx.zone });
    trainers.caught(t, w.speciesId);
    t.stats.captures++;
    if (w.shiny) t.stats.shinies++;
    lines.push(`${e('capsula')} **${SPECIES[w.speciesId].name}** foi capturado${created.location === 'box' ? ' e enviado para a **caixa**' : ' e entrou na sua **equipe**'}!`);
    const g = await getConfig(doc.guildId); g.stats.captures++; await g.save();
    log(client, doc.guildId, 'captura', 'Primal capturado', [`${e('perfil')} <@${t.userId}> capturou **${SPECIES[w.speciesId].name}** Nv. ${w.level}${w.shiny ? ` ${e('brilho')} **Brilhante**` : ''}`, `${e('capsula')} ${ITEMS[st.capture.item].name} • ${ZONE[ctx.zone]?.name || '—'}`]);
    if (w.shiny || LEGEND.includes(SPECIES[w.speciesId].rarity)) log(client, doc.guildId, 'raro', 'Captura especial!', [`<@${t.userId}> capturou ${w.shiny ? 'um **brilhante** ' : ''}**${SPECIES[w.speciesId].name}**!`]);
  }

  // aparição do canal
  if (ctx.spawnId) {
    const sp = await Spawn.findById(ctx.spawnId);
    if (sp && sp.status === 'active') {
      if (st.endReason === 'capture') { sp.status = 'captured'; sp.resolvedBy = t.userId; }
      else if (won) { sp.status = 'defeated'; sp.resolvedBy = t.userId; }
      else { sp.lockedBy = null; sp.lockedUntil = null; }
      await sp.save();
      require('./spawner').refreshSpawnMessage(client, sp).catch(() => {});
    }
  }

  // recompensas
  if (st.kind === 'npc' && won) {
    const money = Math.floor((ctx.npcMoney || 500) * cfg.economy.moneyMult);
    trainers.addMoney(t, money);
    t.stats.battlesWon++;
    lines.push(`${e('moedas')} Você ganhou **${fmt(money)} moedas** de ${ctx.npcName}.`);
    if (ctx.arenaId && !t.badges.includes(ctx.arenaId)) {
      const a = ALL_ARENAS.find(x => x.id === ctx.arenaId);
      t.badges.push(ctx.arenaId);
      lines.push(`${e('insignia')} Você conquistou a **${a.badge}**! (${t.badges.length}/8)`);
      lines.push(`${e("mapa")} Você seguiu viagem para **${cityOf(t).name}**: agora encontra primais até o **Nv. ${levelCap(t)}**.`);
      log(client, doc.guildId, 'arena', 'Insígnia conquistada', [`<@${t.userId}> derrotou **${a.leader}** e ganhou a **${a.badge}** (${t.badges.length}/8)`]);
    }
    if (ctx.leagueStep != null) {
      const LEAGUE = regionOf(ctx.region || t.region).league;
      const reg = regionOf(ctx.region || t.region);
      t.leagueProgress = ctx.leagueStep + 1;
      if (ctx.leagueStep === LEAGUE.length - 1) {
        const firstWin = !t.leagueWins;
        t.leagueWins++; t.leagueProgress = 0;
        t.hallOfFame.push({ at: new Date(), team: docs.map(c => c.speciesId) });
        lines.push(`${e('coroa')} **Você é o novo Campeão de ${reg.short}!** Seu time entrou para o Hall da Fama.`);
        const nextRegion = REGION_LIST.find(r => r.requires === reg.id);
        if (firstWin && nextRegion) lines.push(`${e('mapa')} **Nova região liberada: ${nextRegion.name}!** Em **Mais sistemas → Viajar entre regiões** você pode começar do zero lá. Seu progresso aqui fica guardado.`);
        log(client, doc.guildId, 'liga', 'Novo campeão!', [`${e('coroa')} <@${t.userId}> venceu a Liga de ${reg.short}!`]);
        if (cfg.championRoleId) i.member?.roles?.add(cfg.championRoleId).catch(() => {});
      } else lines.push(`${e('liga')} Próximo desafio: **${LEAGUE[ctx.leagueStep + 1].leader}** — ${LEAGUE[ctx.leagueStep + 1].title}.`);
    }
  } else if (st.kind === 'wild' && won) {
    t.stats.battlesWon++;
    const money = Math.floor(st.sides[1].team[0].level * 12 * cfg.economy.moneyMult);
    trainers.addMoney(t, money);
    lines.push(`${e('moedas')} Você encontrou **${fmt(money)} moedas** após a batalha.`);
  } else if (st.endReason === 'ko' && st.winner === 1) {
    t.stats.battlesLost++;
    const lost = Math.min(3000, Math.floor(t.money * 0.05));
    trainers.addMoney(t, -lost);
    if (ctx.leagueStep != null) t.leagueProgress = 0;
    lines.push(`${e('desmaio')} Você perdeu **${fmt(lost)} moedas** na correria até o Centro de Cura. Passe no **Centro de Cura** da central para tratar sua equipe.`);
  }
  if (ctx.towerFloor) {
    const r = require('../modules/tower').onFinish(t, ctx.towerFloor, won);
    lines.push(...r.lines.map(l => fx(l)));
  }
  await t.save();
  await save(doc);

  const buttons = [ui.btn(`m:team:${t.userId}`, 'Equipe', { icon: 'grupo' }), ui.btn(`m:center:${t.userId}`, 'Centro de Cura', { icon: 'cura' })];
  if (ctx.towerFloor) buttons.unshift(won ? ui.btn(`tw:fight:${t.userId}`, `Andar ${ctx.towerFloor + 1}`, { style: 'danger', icon: 'escada' }) : ui.btn(`tw:home:${t.userId}`, 'Torre', { icon: 'castelo' }));
  if (ctx.source === 'explore') buttons.unshift(ui.btn(`x:go:${t.userId}:${ctx.zone}`, 'Explorar de novo', { style: 'primary', icon: 'explorar' }));
  if (ctx.leagueStep != null && won && ctx.leagueStep < regionOf(ctx.region || t.region).league.length - 1) buttons.unshift(ui.btn(`a:league:${t.userId}:${ctx.leagueStep + 1}`, 'Próximo desafio', { style: 'primary', icon: 'liga' }));
  const learner = docs.find(c => c.pendingMoves.length);
  if (learner) buttons.push(ui.btn(`c:moves:${t.userId}:${learner._id}`, 'Golpes novos!', { style: 'success', icon: 'codex' }));
  const extra = [ui.sep(), ui.text(`### ${e(won || st.endReason === 'capture' ? 'trofeu' : 'bandeira')} Resultado\n${lines.join('\n') || 'A batalha terminou.'}`), ...files.map(f => ui.gallery(f.name)), ...ui.rows(buttons)];
  const payload = await renderPayload(doc, { extra });
  payload.files.push(...files.map(f => new (require('discord.js').AttachmentBuilder)(f.data, { name: f.name })));
  return ui.send(i, payload);
}

// Exibe a batalha recém-criada (editando a mensagem atual ou numa nova) e guarda a referência da mensagem
async function present(i, doc, { newMessage = false } = {}) {
  const payload = await renderPayload(doc);
  const msg = newMessage ? await ui.sendNew(i, payload) : await ui.send(i, payload);
  doc.channelId = i.channelId;
  doc.messageId = msg?.id || null;
  await save(doc);
  return msg;
}

// Retomar/abandonar batalha
async function resume(i) {
  const doc = await activeBattleOf(i.guildId, i.user.id);
  if (!doc) throw new UserError('Você não tem nenhuma batalha em andamento.', { icon: 'batalha' });
  if (doc.kind === 'pvp') return i.followUp({ ...(await pvpControls(doc, doc.users.indexOf(i.user.id))), flags: ui.V2 | ui.EPHEMERAL });
  const payload = await renderPayload(doc);
  return i.followUp(payload);
}

async function abandon(i, client) {
  const doc = await activeBattleOf(i.guildId, i.user.id);
  if (!doc) throw new UserError('Você não tem nenhuma batalha em andamento.');
  const side = doc.users.indexOf(i.user.id);
  doc.state.over = true; doc.state.winner = 1 - side; doc.state.endReason = 'forfeit';
  doc.state.log = [`{bandeira} Batalha abandonada.`];
  if (doc.kind === 'pvp') { await save(doc); return finishPvp(client, doc); }
  doc.active = false;
  await save(doc);
  if (doc.context?.spawnId) await Spawn.updateOne({ _id: doc.context.spawnId, lockedBy: i.user.id }, { lockedBy: null, lockedUntil: null });
  // abandonar a Torre conta como derrota
  if (doc.context?.towerFloor) {
    const t = await trainers.get(doc.guildId, i.user.id);
    if (t) { require('../modules/tower').onFinish(t, doc.context.towerFloor, false); await t.save(); }
  }
}

module.exports = { present, newId, activeBattleOf, ensureFree, startWild, startNpc, renderPayload, act, pvpMenu, pvpAct, pvpForfeit, refreshPublic, finishPvp, resume, abandon, save, playerTeam, BATTLE_ITEMS };
