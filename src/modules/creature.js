'use strict';
// Ficha do primal (Central → Cuidar, Equipe ou Caixa) — ficha completa e cuidados: alimentar, dormir, carinho, banho, treino, cura, golpes, itens, apelido e soltura.
const Creature = require('../models/Creature');
const { SPECIES, RARITY } = require('../data/species');
const { MOVES } = require('../data/moves');
const { TYPES, typeNames } = require('../data/types');
const { ITEMS } = require('../data/items');
const { STAT_NAMES, NATURES, MAX_LEVEL } = require('../data/world');
const { learnset, xpForLevel } = require('../engine/stats');
const { isSleeping, sleepDuration, canAct, clamp, mood, healthLabel } = require('../engine/care');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, typeE, itemE } = require('../util/emojis');
const { fmt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const progress = require('../services/progress');
const battles = require('../services/battles');
const { menuBtn, creatureOptions } = require('./common');

const MIN = 60_000;
const PET_CD = 20 * MIN;
const BATH_CD = 3 * 60 * MIN;
const RECALL_COST = 500;
const TRAIN_STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

// Quando e como o primal evolui, e quanto falta (níveis e XP, ou o item/troca necessários)
function evolutionInfo(c, t) {
  const sp = SPECIES[c.speciesId];
  const lines = [];
  if (c.level < MAX_LEVEL) {
    const next = xpForLevel(sp.growth, c.level + 1) - c.xp;
    lines.push(`${e('xp')} Próximo nível (**${c.level + 1}**): faltam **${fmt(Math.max(0, next))} XP**`);
  } else lines.push(`${e('xp')} Nível máximo alcançado.`);
  const evo = sp.evo;
  if (!evo) { lines.push(`${e('magia')} Forma final: **${sp.name}** não evolui mais.`); return lines; }
  const to = SPECIES[evo.to].name;
  const lock = c.evolutionLock ? ` ${e('cadeado')} *(evolução bloqueada em Mais → Liberar evolução)*` : '';
  if (evo.level) {
    if (c.level >= evo.level) lines.push(`${e('magia')} Evolui para **${to}** no **Nv. ${evo.level}**: já pode evoluir, basta subir mais um nível.${lock}`);
    else {
      const xp = xpForLevel(sp.growth, evo.level) - c.xp;
      const lv = evo.level - c.level;
      lines.push(`${e('magia')} Evolui para **${to}** no **Nv. ${evo.level}**: faltam **${lv} ${lv === 1 ? 'nível' : 'níveis'}** (${fmt(Math.max(0, xp))} XP).${lock}`);
    }
  } else if (evo.item) {
    const have = trainers.itemCount(t, evo.item);
    lines.push(`${itemE(evo.item)} Evolui para **${to}** com **${ITEMS[evo.item].name}**: ${have ? `você tem **${have}**, use em **Usar item**` : 'você ainda não tem esse item'}.${lock}`);
  } else if (evo.trade) {
    lines.push(`${e('troca')} Evolui para **${to}** ao ser **trocado** com outro treinador.${lock}`);
  }
  return lines;
}

const cdLeft = (last, cd) => (last ? Math.max(0, new Date(last).getTime() + cd - Date.now()) : 0);
const when = ms => (ms > 0 ? ts(Date.now() + ms) : '**agora**');

function requireCare(cfg) {
  if (!cfg.modules.care) throw new UserError('O sistema de cuidados está desativado neste servidor.', { icon: 'cadeado' });
}

async function load(i, cid) {
  const t = await trainers.requireTrainer(i);
  const c = await creatures.getOwned(i, cid);
  if (c.isEgg) throw new UserError(`Esse ovo ainda está chocando. Ele nasce ${ts(c.hatchAt)}.`, { title: 'Ovo', icon: 'ovo' });
  creatures.refreshCare(c);
  return { t, c, cfg: await getConfig(i.guildId) };
}

async function ensureNotFighting(i, c) {
  const b = await battles.activeBattleOf(i.guildId, i.user.id);
  if (b && b.state?.sides?.[b.users.indexOf(i.user.id)]?.team?.some(x => x.cid === String(c._id))) {
    throw new UserError(`**${creatures.nameOf(c)}** está em uma batalha agora. Termine-a antes.`, { icon: 'batalha' });
  }
}

// ── Ficha principal ──
async function view(i, cid, { notice, files = [], cache } = {}) {
  const { t, c, cfg } = cache || await load(i, cid);
  await c.save();
  const uid = i.user.id;
  const id = String(c._id);
  const sp = SPECIES[c.speciesId];
  const img = await cards.creatureCard(c.toObject(), { owner: t.name, art: artMap(cfg)[c.speciesId] });
  const sleeping = isSleeping(c.care);
  const trainLeft = cdLeft(c.care.lastTrain, cfg.economy.trainCooldown * MIN);
  const petLeft = cdLeft(c.care.lastPet, PET_CD);
  const bathLeft = cdLeft(c.care.lastBath, BATH_CD);
  const st = creatures.statsOf(c);
  const m = mood(c.care);
  const where = { party: 'Equipe', box: 'Caixa', daycare: 'Criadouro' }[c.location];
  const info = [
    `${e('perfil')} Dono: <@${c.ownerId}>  •  ${typeE(sp.types[0])} **${sp.name}** (${typeNames(sp.types)})  •  ${e(`r_${sp.rarity}`)} ${RARITY[sp.rarity].name}  •  ${e('caixa')} ${where}`,
    ...evolutionInfo(c, t),
    `${e('coracao')} Humor: **${m.label}**  •  ${e('estetoscopio')} Saúde: **${healthLabel(c.care)}**${sleeping ? `  •  ${e('dormir')} Acorda ${ts(c.care.sleepingUntil)}` : ''}`,
    `${e('treinar')} Próx. treino: ${when(trainLeft)}  •  ${e('carinho')} Carinho: ${when(petLeft)}  •  ${e('banho')} Banho: ${when(bathLeft)}`,
    c.pendingMoves.length ? `${e('codex')} **${c.pendingMoves.length}** golpe(s) novo(s) esperando para ser aprendido(s)!` : null
  ].filter(Boolean);
  const party = await creatures.party(i.guildId, uid);
  const body = [
    ui.hero('pata', creatures.nameOf(c), `${sp.name} • Nv. ${c.level} • ${NATURES[c.nature]?.name || ''}${c.shiny ? ' • Brilhante' : ''}`),
    notice ? ui.text(notice) : null,
    ui.gallery('ficha.png'),
    ...files.map(f => ui.gallery(f.name)),
    ui.text(info.join('\n')),
    ui.sep(),
    ui.row(
      ui.btn(`c:feed:${uid}:${id}`, 'Alimentar', { style: 'success', icon: 'comer', disabled: sleeping }),
      ui.btn(`c:sleep:${uid}:${id}`, sleeping ? 'Acordar' : 'Dormir', { style: 'primary', icon: 'dormir' }),
      ui.btn(`c:pet:${uid}:${id}`, 'Carinho', { icon: 'carinho', disabled: sleeping || petLeft > 0 }),
      ui.btn(`c:bath:${uid}:${id}`, 'Banho', { icon: 'banho', disabled: sleeping || bathLeft > 0 }),
      ui.btn(`c:train:${uid}:${id}`, 'Treinar', { style: 'danger', icon: 'treinar', disabled: sleeping || trainLeft > 0 })
    ),
    ui.row(
      ui.btn(`c:heal:${uid}:${id}`, 'Curar', { icon: 'cura', disabled: c.hp >= st.hp && !c.status && c.care.health >= 100 && c.moves.every(x => x.pp >= MOVES[x.id].pp) }),
      ui.btn(`c:item:${uid}:${id}`, 'Usar item', { icon: 'mochila' }),
      ui.btn(`c:moves:${uid}:${id}`, c.pendingMoves.length ? `Golpes (${c.pendingMoves.length})` : 'Golpes', { style: c.pendingMoves.length ? 'success' : 'secondary', icon: 'codex' }),
      ui.btn(`c:ren:${uid}:${id}`, 'Renomear', { icon: 'editar' }),
      ui.btn(`c:more:${uid}:${id}`, 'Mais', { icon: 'ajustes' })
    ),
    party.filter(x => !x.isEgg).length > 1 ? ui.select(`c:sel:${uid}`, 'Ver outro primal da equipe', creatureOptions(party.filter(x => !x.isEgg), { current: id })) : null,
    ui.row(ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }), ui.btn(`c:view:${uid}:${id}`, 'Atualizar', { icon: 'atualizar' }), menuBtn(uid))
  ];
  return ui.send(i, ui.view(ui.container(body), { files: [ui.file(img, 'ficha.png'), ...files] }));
}

// Mais opções (organização)
async function more(i, cid) {
  const { c } = await load(i, cid);
  const uid = i.user.id; const id = String(c._id);
  const sp = SPECIES[c.speciesId];
  const evoTxt = sp.evo ? (sp.evo.level ? `evolui no nível **${sp.evo.level}**` : sp.evo.item ? `evolui com **${ITEMS[sp.evo.item].name}**` : 'evolui ao ser **trocado**') : 'não evolui';
  return ui.send(i, ui.view(ui.container(
    ui.hero('ajustes', `Organizar ${creatures.nameOf(c)}`, `${sp.name} • Nv. ${c.level}`),
    ui.text([
      `${e('favorito')} Favorito: **${c.favorite ? 'sim' : 'não'}** — favoritos aparecem primeiro na caixa e não podem ser soltos.`,
      `${e('cadeado')} Evolução: **${c.evolutionLock ? 'bloqueada' : 'liberada'}** — esta espécie ${evoTxt}.`,
      `${e('caixa')} Local: **${{ party: 'Equipe', box: 'Caixa', daycare: 'Criadouro' }[c.location]}**`,
      `${e('pergaminho')} Relembrar golpes antigos custa **${fmt(RECALL_COST)} moedas**.`
    ].join('\n')),
    ui.sep(),
    ui.row(
      ui.btn(`c:fav:${uid}:${id}`, c.favorite ? 'Desfavoritar' : 'Favoritar', { icon: 'favorito' }),
      ui.btn(`c:lock:${uid}:${id}`, c.evolutionLock ? 'Liberar evolução' : 'Bloquear evolução', { icon: 'cadeado', disabled: !sp.evo }),
      ui.btn(`c:move:${uid}:${id}`, c.location === 'party' ? 'Mover para a caixa' : 'Levar para a equipe', { icon: 'caixa', disabled: c.location === 'daycare' }),
      ui.btn(`c:recall:${uid}:${id}`, 'Relembrar golpes', { icon: 'pergaminho' })
    ),
    ui.row(
      ui.btn(`c:rel:${uid}:${id}`, 'Soltar na natureza', { style: 'danger', icon: 'lixo', disabled: c.favorite }),
      ui.btn(`c:view:${uid}:${id}`, 'Voltar à ficha', { icon: 'voltar' })
    )
  )));
}

// ── Cuidados ──
async function sleep(i, cid) {
  const cache = await load(i, cid);
  const { c } = cache;
  await ensureNotFighting(i, c);
  let notice;
  if (isSleeping(c.care)) {
    c.care.sleepingUntil = null;
    notice = `${e('amanhecer')} **${creatures.nameOf(c)}** acordou com energia em **${c.care.energy}%**.`;
  } else {
    if (c.care.energy >= 95) throw new UserError(`**${creatures.nameOf(c)}** está cheio de energia e não quer dormir agora.`, { icon: 'dormir' });
    const ms = sleepDuration(c.care);
    c.care.sleepingUntil = new Date(Date.now() + ms);
    notice = `${e('dormir')} **${creatures.nameOf(c)}** foi dormir. A energia enche até ${ts(c.care.sleepingUntil)}. Enquanto dorme, ele não luta nem sai em expedições.`;
  }
  c.markModified('care');
  return view(i, cid, { notice, cache });
}

async function pet(i, cid) {
  const cache = await load(i, cid);
  const { t, c } = cache;
  if (isSleeping(c.care)) throw new UserError('Shh... ele está dormindo.', { icon: 'dormir' });
  const left = cdLeft(c.care.lastPet, PET_CD);
  if (left) throw new UserError(`**${creatures.nameOf(c)}** acabou de ganhar carinho. Tente de novo ${ts(Date.now() + left)}.`, { icon: 'relogio' });
  const gain = c.care.hunger < 20 ? 4 : 8 + Math.floor(Math.random() * 5);
  c.care.happiness = clamp(c.care.happiness + gain);
  c.care.lastPet = new Date();
  c.markModified('care');
  t.stats.cares = (t.stats.cares || 0) + 1;
  await t.save();
  const reactions = ['se esfregou na sua mão', 'fechou os olhos de alegria', 'pulou no seu colo', 'fez um som feliz', 'deu voltas ao seu redor'];
  return view(i, cid, { notice: `${e('carinho')} **${creatures.nameOf(c)}** ${reactions[Math.floor(Math.random() * reactions.length)]}! Felicidade **+${gain}** (${c.care.happiness}%).${c.care.hunger < 20 ? '\n-# Ele está com fome e não aproveitou muito o carinho.' : ''}`, cache });
}

async function bath(i, cid) {
  const cache = await load(i, cid);
  const { t, c } = cache;
  if (isSleeping(c.care)) throw new UserError('Ele está dormindo. Dê banho depois.', { icon: 'dormir' });
  const left = cdLeft(c.care.lastBath, BATH_CD);
  if (left) throw new UserError(`**${creatures.nameOf(c)}** já está limpinho. Próximo banho ${ts(Date.now() + left)}.`, { icon: 'relogio' });
  c.care.happiness = clamp(c.care.happiness + 6);
  c.care.health = clamp(c.care.health + 12);
  c.care.lastBath = new Date();
  c.markModified('care');
  t.stats.cares = (t.stats.cares || 0) + 1;
  await t.save();
  return view(i, cid, { notice: `${e('banho')} **${creatures.nameOf(c)}** tomou um banho refrescante! Felicidade +6 • Saúde +12.`, cache });
}

async function heal(i, cid) {
  const cache = await load(i, cid);
  const { t, c } = cache;
  await ensureNotFighting(i, c);
  const lines = [];
  const st = creatures.statsOf(c);
  if (c.hp < st.hp || c.status || c.moves.some(m => m.pp < MOVES[m.id].pp)) { creatures.heal(c); lines.push(`${e('cura')} PV, PP e estados restaurados no Centro de Cura.`); }
  if (c.care.health < 100) {
    if (trainers.itemCount(t, 'remedio') > 0) { const r = await progress.useOnCreature(c, t, 'remedio'); lines.push(...r.lines); await t.save(); }
    else lines.push(`${e('alerta')} A saúde está em **${c.care.health}%**. Compre um **Remédio Herbal** na loja para tratá-lo.`);
  }
  return view(i, cid, { notice: lines.join('\n') || `${e('sim')} Já está em perfeito estado.`, cache });
}

// ── Alimentar ──
async function feedMenu(i, cid) {
  const { t, c } = await load(i, cid);
  const uid = i.user.id;
  const foods = Object.values(ITEMS).filter(it => it.kind === 'comida' && trainers.itemCount(t, it.id) > 0);
  return ui.send(i, ui.view(ui.container(
    ui.hero('comer', `Alimentar ${creatures.nameOf(c)}`, `Fome ${c.care.hunger}% • Energia ${c.care.energy}% • Felicidade ${c.care.happiness}%`),
    foods.length
      ? ui.select(`c:use:${uid}:${c._id}`, 'Escolha a comida', foods.map(it => ({ label: `${it.name} ×${trainers.itemCount(t, it.id)}`, value: it.id, description: it.desc, icon: 'comer' })))
      : ui.text(`${e('alerta')} Você não tem comida. Compre na **Loja** ou consiga em **expedições**.`),
    ui.row(ui.btn(`sh:shop:${uid}:comida`, 'Comprar comida', { icon: 'loja' }), ui.btn(`c:view:${uid}:${c._id}`, 'Voltar', { icon: 'voltar' }))
  )));
}

// ── Usar item ──
async function itemMenu(i, cid) {
  const { t, c } = await load(i, cid);
  const uid = i.user.id;
  const usable = [...t.items.keys()].filter(id => trainers.itemCount(t, id) > 0 && progress.usableOnCreature(id) && !progress.itemEffect(c, id));
  return ui.send(i, ui.view(ui.container(
    ui.hero('mochila', `Usar item em ${creatures.nameOf(c)}`, 'Só aparecem itens que fazem efeito agora'),
    usable.length
      ? ui.select(`c:use:${uid}:${c._id}`, 'Escolha o item', usable.map(id => ({ label: `${ITEMS[id].name} ×${trainers.itemCount(t, id)}`, value: id, description: ITEMS[id].desc })))
      : ui.text(`${e('info')} Nenhum item da sua mochila tem efeito neste primal agora.`),
    ui.row(ui.btn(`sh:bag:${uid}:cura`, 'Mochila', { icon: 'mochila' }), ui.btn(`c:view:${uid}:${c._id}`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function useItem(i, cid, itemId) {
  const cache = await load(i, cid);
  const { t, c, cfg } = cache;
  await ensureNotFighting(i, c);
  const r = await progress.useOnCreature(c, t, itemId, { arts: artMap(cfg), client: i.client, guildId: i.guildId });
  await t.save();
  return view(i, cid, { notice: r.lines.join('\n'), files: r.files, cache });
}

// ── Treino ──
async function trainMenu(i, cid) {
  const { c, cfg } = await load(i, cid);
  const uid = i.user.id;
  const left = cdLeft(c.care.lastTrain, cfg.economy.trainCooldown * MIN);
  if (left) throw new UserError(`**${creatures.nameOf(c)}** ainda está se recuperando do último treino. Próximo ${ts(Date.now() + left)}.`, { icon: 'relogio' });
  const why = canAct(c.care, { energy: 20, hunger: 15 });
  if (why) throw new UserError(`**${creatures.nameOf(c)}** ${why}.`, { title: 'Não dá para treinar agora', icon: 'treinar' });
  const total = Object.values(c.training?.toObject ? c.training.toObject() : c.training || {}).reduce((a, v) => a + (v || 0), 0);
  return ui.send(i, ui.view(ui.container(
    ui.hero('treinar', `Treinar ${creatures.nameOf(c)}`, 'Escolha o foco do treino'),
    ui.text([
      `O treino dá **XP** e **pontos de treino** no atributo escolhido (máx. 252 por atributo, 510 no total — atual: **${total}/510**).`,
      `Custa **20 de energia** e **12 de fome**. ${e('relogio')} Recarga: **${cfg.economy.trainCooldown} min**.`
    ].join('\n')),
    ui.select(`c:trs:${uid}:${c._id}`, 'Foco do treino', TRAIN_STATS.map(k => ({ label: STAT_NAMES[k], value: k, description: `Pontos atuais: ${c.training?.[k] || 0}/252`, icon: 'treinar' }))),
    ui.row(ui.btn(`c:view:${uid}:${c._id}`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function train(i, cid, stat) {
  if (!TRAIN_STATS.includes(stat)) throw new UserError('Atributo inválido.');
  const cache = await load(i, cid);
  const { t, c, cfg } = cache;
  await ensureNotFighting(i, c);
  const left = cdLeft(c.care.lastTrain, cfg.economy.trainCooldown * MIN);
  if (left) throw new UserError(`Próximo treino ${ts(Date.now() + left)}.`, { icon: 'relogio' });
  const why = canAct(c.care, { energy: 20, hunger: 15 });
  if (why) throw new UserError(`**${creatures.nameOf(c)}** ${why}.`, { icon: 'treinar' });
  const tr = c.training?.toObject ? c.training.toObject() : { ...(c.training || {}) };
  const total = Object.values(tr).reduce((a, v) => a + (v || 0), 0);
  const happyBonus = c.care.happiness >= 80 ? 1.25 : c.care.happiness < 30 ? 0.7 : 1;
  const pts = Math.max(0, Math.min(Math.round(8 * happyBonus), 252 - (tr[stat] || 0), 510 - total));
  tr[stat] = (tr[stat] || 0) + pts;
  c.training = tr; c.markModified('training');
  const xp = Math.floor((c.level * 14 + 50) * happyBonus * cfg.economy.xpMult);
  c.care.energy = clamp(c.care.energy - 20);
  c.care.hunger = clamp(c.care.hunger - 12);
  c.care.happiness = clamp(c.care.happiness + 2);
  c.care.lastTrain = new Date();
  c.markModified('care');
  const r = await progress.grantXp(c, t, xp, { arts: artMap(cfg), client: i.client, guildId: i.guildId });
  await t.save();
  const lines = [
    `${e('treinar')} **${creatures.nameOf(c)}** treinou **${STAT_NAMES[stat]}**! ${pts ? `+${pts} pontos de treino` : 'Esse atributo já está no máximo'} • ${e('xp')} +${fmt(xp)} XP`,
    happyBonus > 1 ? `${e('coracao')} Por estar feliz, rendeu mais no treino!` : happyBonus < 1 ? `${e('alerta')} Triste, ele não se dedicou muito. Dê carinho e comida.` : null,
    ...r.lines
  ].filter(Boolean);
  return view(i, cid, { notice: lines.join('\n'), files: r.files, cache });
}

// ── Golpes ──
function moveLine(id, pp) {
  const m = MOVES[id];
  const cat = { F: 'Físico', E: 'Especial', S: 'Status' }[m.cat];
  return `${typeE(m.type)} **${m.name}** — ${TYPES[m.type].name} • ${cat}${m.power ? ` • Poder ${m.power}` : ''} • Precisão ${m.acc ?? '—'}${pp != null ? ` • PP ${pp}/${m.pp}` : ` • PP ${m.pp}`}`;
}

async function movesView(i, cid, notice) {
  const { c } = await load(i, cid);
  const uid = i.user.id; const id = String(c._id);
  await c.save();
  return ui.send(i, ui.view(ui.container(
    ui.hero('codex', `Golpes de ${creatures.nameOf(c)}`, `${c.moves.length}/4 golpes conhecidos`),
    notice ? ui.text(notice) : null,
    ui.text(c.moves.map(m => moveLine(m.id, m.pp)).join('\n') || 'Nenhum golpe.'),
    c.pendingMoves.length ? ui.text(`### ${e('brilhinho')} Para aprender\n${c.pendingMoves.map(mid => moveLine(mid)).join('\n')}`) : null,
    ui.sep(),
    c.pendingMoves.length ? ui.select(`c:learn:${uid}:${id}`, 'Escolha um golpe novo para aprender', c.pendingMoves.map(mid => ({ label: MOVES[mid].name, value: mid, description: `${TYPES[MOVES[mid].type].name} • ${MOVES[mid].power ? `Poder ${MOVES[mid].power}` : 'Status'}`, icon: `t_${MOVES[mid].type}` }))) : null,
    ui.row(ui.btn(`c:recall:${uid}:${id}`, 'Relembrar golpes', { icon: 'pergaminho' }), ui.btn(`c:view:${uid}:${id}`, 'Voltar à ficha', { icon: 'voltar' }))
  )));
}

async function learnPick(i, cid, moveId) {
  const { c } = await load(i, cid);
  if (!c.pendingMoves.includes(moveId)) throw new UserError('Esse golpe não está disponível para aprender.');
  const uid = i.user.id;
  if (c.moves.length < 4) {
    c.moves.push({ id: moveId, pp: MOVES[moveId].pp });
    c.pendingMoves = c.pendingMoves.filter(x => x !== moveId);
    await c.save();
    return movesView(i, cid, `${e('sim')} **${creatures.nameOf(c)}** aprendeu **${MOVES[moveId].name}**!`);
  }
  return ui.send(i, ui.view(ui.container(
    ui.hero('codex', `Aprender ${MOVES[moveId].name}`, 'Escolha qual golpe será esquecido'),
    ui.text(moveLine(moveId)),
    ui.select(`c:repl:${uid}:${c._id}:${moveId}`, 'Esquecer qual golpe?', [
      ...c.moves.map((m, idx) => ({ label: `Esquecer ${MOVES[m.id].name}`, value: String(idx), description: `${TYPES[MOVES[m.id].type].name} • ${MOVES[m.id].power ? `Poder ${MOVES[m.id].power}` : 'Status'}`, icon: `t_${MOVES[m.id].type}` })),
      { label: `Não aprender ${MOVES[moveId].name}`, value: 'skip', description: 'O golpe sai da lista de pendentes', icon: 'nao' }
    ]),
    ui.row(ui.btn(`c:moves:${uid}:${c._id}`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function replaceMove(i, cid, moveId, choice) {
  const { c } = await load(i, cid);
  if (!c.pendingMoves.includes(moveId)) throw new UserError('Esse golpe não está mais disponível.');
  c.pendingMoves = c.pendingMoves.filter(x => x !== moveId);
  let notice;
  if (choice === 'skip') notice = `${e('nao')} **${creatures.nameOf(c)}** não aprendeu **${MOVES[moveId].name}**.`;
  else {
    const idx = Number(choice);
    const old = c.moves[idx];
    if (!old) throw new UserError('Golpe inválido.');
    c.moves.splice(idx, 1, { id: moveId, pp: MOVES[moveId].pp });
    notice = `${e('sim')} **${creatures.nameOf(c)}** esqueceu **${MOVES[old.id].name}** e aprendeu **${MOVES[moveId].name}**!`;
  }
  await c.save();
  return movesView(i, cid, notice);
}

async function recallMenu(i, cid) {
  const { t, c } = await load(i, cid);
  const uid = i.user.id;
  const known = new Set([...c.moves.map(m => m.id), ...c.pendingMoves]);
  const opts = learnset(c.speciesId).filter(([lvl, id]) => lvl <= c.level && !known.has(id)).map(([lvl, id]) => ({ label: MOVES[id].name, value: id, description: `Nv. ${lvl} • ${TYPES[MOVES[id].type].name} • ${MOVES[id].power ? `Poder ${MOVES[id].power}` : 'Status'}`, icon: `t_${MOVES[id].type}` }));
  return ui.send(i, ui.view(ui.container(
    ui.hero('pergaminho', 'Relembrar golpes', `Custo: ${fmt(RECALL_COST)} moedas por golpe • Saldo: ${fmt(t.money)}`),
    opts.length ? ui.select(`c:recok:${uid}:${c._id}`, 'Escolha o golpe para relembrar', opts.slice(-25)) : ui.text(`${e('info')} Não há golpes antigos para relembrar.`),
    ui.row(ui.btn(`c:moves:${uid}:${c._id}`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function recall(i, cid, moveId) {
  const { t, c } = await load(i, cid);
  if (!learnset(c.speciesId).some(([lvl, id]) => id === moveId && lvl <= c.level)) throw new UserError('Esse golpe não pode ser relembrado.');
  if (c.moves.some(m => m.id === moveId) || c.pendingMoves.includes(moveId)) throw new UserError('Esse golpe já está disponível.');
  trainers.spend(t, RECALL_COST);
  c.pendingMoves.push(moveId);
  await Promise.all([t.save(), c.save()]);
  return learnPick(i, cid, moveId);
}

// ── Apelido ──
function renameModal(i, cid, current) {
  return i.showModal(ui.modal(`c:renm:${i.user.id}:${cid}`, 'Renomear primal', ui.input('nome', 'Novo apelido (vazio = nome da espécie)', { value: current || '', required: false, max: 20 })));
}
const cleanName = s => String(s || '').replace(/[<>@*_~`|#:\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);

async function rename(i, cid) {
  const cache = await load(i, cid);
  const name = cleanName(ui.field(i, 'nome'));
  cache.c.nickname = name || null;
  return view(i, cid, { notice: name ? `${e('editar')} Agora ele se chama **${name}**!` : `${e('editar')} O apelido foi removido.`, cache });
}

// ── Organização ──
async function toggleFav(i, cid) {
  const cache = await load(i, cid);
  cache.c.favorite = !cache.c.favorite;
  return view(i, cid, { notice: `${e('favorito')} ${cache.c.favorite ? 'Marcado como favorito.' : 'Removido dos favoritos.'}`, cache });
}

async function toggleLock(i, cid) {
  const cache = await load(i, cid);
  cache.c.evolutionLock = !cache.c.evolutionLock;
  return view(i, cid, { notice: `${e('cadeado')} Evolução ${cache.c.evolutionLock ? '**bloqueada**' : '**liberada**'}.`, cache });
}

async function moveLocation(i, cid) {
  const cache = await load(i, cid);
  const { c } = cache;
  await ensureNotFighting(i, c);
  const party = await creatures.party(i.guildId, i.user.id);
  let notice;
  if (c.location === 'party') {
    if (party.filter(x => !x.isEgg && String(x._id) !== String(c._id)).length < 1) throw new UserError('Sua equipe precisa ter pelo menos um primal.', { icon: 'grupo' });
    c.location = 'box'; c.slot = 0;
    notice = `${e('caixa')} **${creatures.nameOf(c)}** foi guardado na caixa.`;
  } else if (c.location === 'box') {
    if (party.length >= creatures.PARTY_MAX) throw new UserError('Sua equipe já tem 6 primais. Guarde um na caixa antes.', { icon: 'grupo' });
    c.location = 'party'; c.slot = party.length;
    notice = `${e('grupo')} **${creatures.nameOf(c)}** entrou na equipe.`;
  } else throw new UserError('Retire o primal do criadouro primeiro.', { icon: 'ovo' });
  await c.save();
  await creatures.normalizeSlots(i.guildId, i.user.id);
  return view(i, cid, { notice, cache });
}

async function releaseAsk(i, cid) {
  const { c } = await load(i, cid);
  if (c.favorite) throw new UserError('Primais favoritos não podem ser soltos. Desfavorite antes.', { icon: 'favorito' });
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.hero('alerta', `Soltar ${creatures.nameOf(c)}?`, 'Esta ação não pode ser desfeita'),
    ui.text(`**${creatures.nameOf(c)}** (${SPECIES[c.speciesId].name} Nv. ${c.level}) voltará para a natureza para sempre. Você recebe **${fmt(c.level * 20)} moedas** de ajuda de custo.`),
    ui.row(ui.btn(`c:relok:${uid}:${c._id}`, 'Sim, soltar', { style: 'danger', icon: 'lixo' }), ui.btn(`c:view:${uid}:${c._id}`, 'Cancelar', { icon: 'voltar' }))
  )));
}

async function release(i, cid) {
  const { t, c } = await load(i, cid);
  if (c.favorite) throw new UserError('Primais favoritos não podem ser soltos.');
  await ensureNotFighting(i, c);
  if (c.location === 'party') {
    const party = await creatures.party(i.guildId, i.user.id);
    if (party.filter(x => !x.isEgg && String(x._id) !== String(c._id)).length < 1) throw new UserError('Você não pode soltar o último primal da sua equipe.', { icon: 'grupo' });
  }
  if (t.daycare.parents.includes(String(c._id))) t.daycare.parents = t.daycare.parents.filter(x => x !== String(c._id));
  const name = creatures.nameOf(c);
  trainers.addMoney(t, c.level * 20);
  t.stats.released = (t.stats.released || 0) + 1;
  await c.deleteOne();
  await t.save();
  await creatures.normalizeSlots(i.guildId, i.user.id);
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.hero('broto', `Até logo, ${name}!`, 'Ele voltou para a natureza'),
    ui.text(`${e('moedas')} Você recebeu **${fmt(c.level * 20)} moedas**.`),
    ui.row(ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }), menuBtn(uid))
  )));
}

// ── Escolha ──
async function pick(i) {
  await trainers.requireTrainer(i);
  const uid = i.user.id;
  const party = await creatures.party(i.guildId, uid);
  const list = party.filter(c => !c.isEgg).map(c => creatures.refreshCare(c));
  return ui.send(i, ui.view(ui.container(
    ui.hero('coracao', 'Cuidar dos primais', 'Escolha quem vai receber atenção'),
    ui.text(`Primais bem cuidados ficam **mais fortes**: rendem mais XP, treinam melhor e podem até aguentar um golpe fatal por você.\n-# Fome e felicidade caem com o tempo. Durma para recuperar energia.`),
    list.length ? ui.select(`c:sel:${uid}`, 'Escolha um primal da equipe', creatureOptions(list)) : ui.text('Sua equipe está vazia.'),
    ui.row(ui.btn(`bx:page:${uid}:0`, 'Escolher da caixa', { icon: 'caixa' }), menuBtn(uid))
  )));
}


const NO_DEFER = new Set(['ren']);

const CARE_ACTIONS = new Set(['feed', 'sleep', 'pet', 'bath', 'train', 'trs']);

async function component(i, { action, args }) {
  const [cid, extra] = args;
  const val = i.values?.[0];
  if (CARE_ACTIONS.has(action)) requireCare(await getConfig(i.guildId));
  switch (action) {
    case 'pick': return pick(i);
    case 'sel': return view(i, val);
    case 'view': return view(i, cid);
    case 'more': return more(i, cid);
    case 'feed': return feedMenu(i, cid);
    case 'item': return itemMenu(i, cid);
    case 'use': return useItem(i, cid, val || extra);
    case 'sleep': return sleep(i, cid);
    case 'pet': return pet(i, cid);
    case 'bath': return bath(i, cid);
    case 'heal': return heal(i, cid);
    case 'train': return trainMenu(i, cid);
    case 'trs': return train(i, cid, val);
    case 'moves': return movesView(i, cid);
    case 'learn': return learnPick(i, cid, val);
    case 'repl': return replaceMove(i, cid, extra, val);
    case 'recall': return recallMenu(i, cid);
    case 'recok': return recall(i, cid, val);
    case 'ren': { const c = await creatures.getOwned(i, cid); return renameModal(i, cid, c.nickname); }
    case 'renm': return rename(i, cid);
    case 'fav': return toggleFav(i, cid);
    case 'lock': return toggleLock(i, cid);
    case 'move': return moveLocation(i, cid);
    case 'rel': return releaseAsk(i, cid);
    case 'relok': return release(i, cid);
  }
}

module.exports = { ns: 'c', component, noDefer: NO_DEFER, view, pick };
