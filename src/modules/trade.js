'use strict';
// Troca segura de primais e moedas entre dois treinadores (Central → Trocar), com evolução por troca.
const Trade = require('../models/Trade');
const Creature = require('../models/Creature');
const { SPECIES } = require('../data/species');
const scenes = require('../render/scenes');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt, clampInt } = require('../util/format');
const { UserError } = require('../util/errors');
const { withLock } = require('../util/locks');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const battles = require('../services/battles');
const progress = require('../services/progress');
const { log } = require('../services/logger');
const { creatureOptions, userPicker, pickedUser } = require('./common');
const menu = require('./menu');

async function requireTrade(i) {
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.trade) throw new UserError('As trocas estão desativadas neste servidor.', { icon: 'cadeado' });
  return cfg;
}

async function loadTrade(i, id, { open = true } = {}) {
  const tr = await Trade.findById(id).catch(() => null);
  if (!tr || tr.guildId !== i.guildId) throw new UserError('Troca não encontrada ou expirada.', { icon: 'relogio' });
  if (open && tr.status !== 'open') throw new UserError(tr.status === 'done' ? 'Esta troca já foi concluída.' : 'Esta troca não está aberta.', { icon: 'troca' });
  const side = tr.a.userId === i.user.id ? 'a' : tr.b.userId === i.user.id ? 'b' : null;
  if (!side) throw new UserError('Você não participa desta troca.', { icon: 'cadeado' });
  return { tr, side };
}

async function payload(guildId, tr, notice) {
  const cfg = await getConfig(guildId);
  const [ta, tb] = await Promise.all([trainers.get(guildId, tr.a.userId), trainers.get(guildId, tr.b.userId)]);
  const [ca, cb] = await Promise.all([tr.a.creatureId ? Creature.findById(tr.a.creatureId) : null, tr.b.creatureId ? Creature.findById(tr.b.creatureId) : null]);
  const img = await scenes.tradeCard(
    { name: ta?.name, creature: ca?.toObject(), money: tr.a.money, confirmed: tr.a.confirmed },
    { name: tb?.name, creature: cb?.toObject(), money: tr.b.money, confirmed: tr.b.confirmed },
    { arts: artMap(cfg) });
  const offer = (t, c, o) => `${e('perfil')} **${t?.name || 'Treinador'}** oferece: ${c ? `**${creatures.nameOf(c)}** (${SPECIES[c.speciesId].name} Nv. ${c.level}${c.shiny ? ', brilhante' : ''})` : 'nenhum primal'}${o.money ? ` + **${fmt(o.money)} moedas**` : ''} ${o.confirmed ? e('sim') : e('ampulheta')}`;
  const evoNote = [ca, cb].filter(c => c && SPECIES[c.speciesId].evo?.trade && !c.evolutionLock).map(c => `${e('magia')} **${SPECIES[c.speciesId].name}** vai evoluir ao ser trocado!`);
  const id = String(tr._id);
  const done = tr.status !== 'open';
  return ui.view(ui.container(
    ui.header('troca', done ? (tr.status === 'done' ? 'Troca concluída!' : 'Troca cancelada') : 'Troca de primais', `${ta?.name || '?'} e ${tb?.name || '?'}`),
    notice ? ui.text(notice) : null,
    ui.gallery('troca.png'),
    ui.text([offer(ta, ca, tr.a), offer(tb, cb, tr.b), ...evoNote].join('\n')),
    done ? null : ui.text('-# Escolha o que oferecer e confirme. Qualquer mudança na oferta desfaz as confirmações.'),
    done ? null : ui.sep(),
    done ? null : ui.row(
      ui.btn(`tr:pick:0:${id}`, 'Escolher primal', { style: 'primary', icon: 'pata' }),
      ui.btn(`tr:money:0:${id}`, 'Moedas', { icon: 'moedas' }),
      ui.btn(`tr:conf:0:${id}`, 'Confirmar', { style: 'success', icon: 'ok' }),
      ui.btn(`tr:cancel:0:${id}`, 'Cancelar', { style: 'danger', icon: 'nao' })
    )
  ), { files: [ui.file(img, 'troca.png')] });
}

async function refresh(client, tr, notice) {
  try {
    const ch = await client.channels.fetch(tr.channelId);
    const msg = await ch.messages.fetch(tr.messageId);
    const p = await payload(tr.guildId, tr, notice);
    await msg.edit({ components: p.components, files: p.files, attachments: [], flags: ui.V2, allowedMentions: { parse: [] } });
  } catch (err) { console.error('[Troca] Falha ao atualizar:', err.message); }
}

async function pickPartner(i) {
  await requireTrade(i);
  await trainers.requireTrainer(i);
  return userPicker(i, {
    icon: 'troca', title: 'Propor uma troca', sub: 'Primais e moedas, com confirmação dos dois lados',
    info: 'Escolha com quem você quer trocar. A proposta aparece no canal e, se a pessoa aceitar, a mesa de troca abre para os dois.\n-# Algumas espécies evoluem ao serem trocadas.',
    customId: `tr:newu:${i.user.id}`, placeholder: 'Escolha o treinador'
  });
}

async function start(i, client) {
  await requireTrade(i);
  const target = await pickedUser(i, client);
  if (!target) throw new UserError('Não encontrei esse usuário.');
  if (target.bot || target.id === i.user.id) throw new UserError('Escolha outro treinador para trocar.');
  const ta = await trainers.requireTrainer(i);
  const tb = await trainers.get(i.guildId, target.id);
  if (!tb) throw new UserError('Esse usuário ainda não começou a jornada em Primalis.', { icon: 'broto' });
  const tr = await Trade.create({ guildId: i.guildId, channelId: i.channelId, a: { userId: i.user.id }, b: { userId: target.id }, status: 'pending' });
  const p = ui.view(ui.container(
    ui.header('troca', 'Proposta de troca', `${ta.name} quer trocar com ${tb.name}`),
    ui.text(`<@${target.id}>, **${ta.name}** quer fazer uma troca com você! Aceite para abrir a mesa de troca.`),
    ui.row(
      ui.btn(`tr:acc:${target.id}:${tr._id}`, 'Aceitar', { style: 'success', icon: 'ok' }),
      ui.btn(`tr:dec:${target.id}:${tr._id}`, 'Recusar', { style: 'danger', icon: 'nao' }),
      ui.btn(`tr:cancel:${i.user.id}:${tr._id}`, 'Cancelar', { icon: 'voltar' })
    )
  ));
  p.allowedMentions = { users: [target.id] };
  const msg = await ui.sendNew(i, p);
  tr.messageId = msg?.id; await tr.save();
  return menu.home(i);
}

async function accept(i, id) {
  await requireTrade(i);
  const tr = await Trade.findOneAndUpdate({ _id: id, status: 'pending', 'b.userId': i.user.id }, { status: 'open', messageId: i.message.id, channelId: i.channelId }, { new: true }).catch(() => null);
  if (!tr) throw new UserError('Esta proposta não está mais disponível.', { icon: 'relogio' });
  return ui.send(i, await payload(i.guildId, tr, `${e('ok')} Mesa de troca aberta!`));
}

async function decline(i, id) {
  const tr = await Trade.findOneAndUpdate({ _id: id, status: { $in: ['pending', 'open'] }, $or: [{ 'a.userId': i.user.id }, { 'b.userId': i.user.id }] }, { status: 'cancelled' }, { new: true }).catch(() => null);
  if (!tr) throw new UserError('Esta troca já terminou.', { icon: 'troca' });
  return ui.send(i, ui.view(ui.container(ui.header('nao', 'Troca cancelada'), ui.text(`<@${i.user.id}> encerrou a troca.`))));
}

async function pickMenu(i, id) {
  const { side } = await loadTrade(i, id);
  const list = await Creature.find({ guildId: i.guildId, ownerId: i.user.id, isEgg: false, location: { $in: ['party', 'box'] } }).sort({ location: -1, level: -1 }).limit(24);
  return i.followUp(ui.view(ui.container(
    ui.header('pata', 'O que você vai oferecer?', side === 'a' ? 'Você abriu a troca' : 'Você foi convidado'),
    ui.select(`tr:offer:${i.user.id}:${id}`, 'Escolha um primal', [{ label: 'Nenhum primal (só moedas)', value: 'none', icon: 'nao' }, ...creatureOptions(list)]),
    ui.text('-# Mostrando os 24 primais de maior nível. Favoritos também podem ser trocados.')
  ), { ephemeral: true }));
}

async function offer(i, id, client) {
  const { tr, side } = await loadTrade(i, id);
  const val = i.values?.[0];
  if (val && val !== 'none') {
    const c = await creatures.getOwned(i, val);
    if (c.isEgg || c.location === 'daycare') throw new UserError('Esse primal não pode ser trocado agora.');
  }
  await Trade.updateOne({ _id: id, status: 'open' }, { [`${side}.creatureId`]: val === 'none' ? null : val, 'a.confirmed': false, 'b.confirmed': false });
  const fresh = await Trade.findById(id);
  await refresh(client, fresh, `${e('atualizar')} <@${i.user.id}> mudou a oferta.`);
  return ui.send(i, ui.view(ui.container(ui.text(`${e('sim')} Oferta atualizada na mesa de troca.`)), { ephemeral: true }));
}

async function moneyModal(i, id) {
  const { tr, side } = await loadTrade(i, id);
  return i.showModal(ui.modal(`tr:moneym:0:${id}`, 'Oferecer moedas', ui.input('qtd', 'Quantidade de moedas (0 para nenhuma)', { value: String(tr[side].money || 0), max: 9 })));
}

async function setMoney(i, id) {
  const { side } = await loadTrade(i, id);
  const t = await trainers.requireTrainer(i);
  const amount = clampInt(ui.field(i, 'qtd'), 0, 1e9, 0);
  if (amount > t.money) throw new UserError(`Você só tem **${fmt(t.money)} moedas**.`, { icon: 'moedas' });
  await Trade.updateOne({ _id: id, status: 'open' }, { [`${side}.money`]: amount, 'a.confirmed': false, 'b.confirmed': false });
  return ui.send(i, await payload(i.guildId, await Trade.findById(id), `${e('moedas')} <@${i.user.id}> ofereceu **${fmt(amount)} moedas**.`));
}

async function confirm(i, id, client) {
  const { tr, side } = await loadTrade(i, id);
  if (!tr.a.creatureId && !tr.b.creatureId) throw new UserError('Pelo menos um dos dois precisa oferecer um primal.', { icon: 'pata' });
  const upd = await Trade.findOneAndUpdate({ _id: id, status: 'open' }, { [`${side}.confirmed`]: true }, { new: true });
  if (!(upd.a.confirmed && upd.b.confirmed)) return ui.send(i, await payload(i.guildId, upd, `${e('ok')} <@${i.user.id}> confirmou. Esperando o outro treinador...`));
  return withLock(`trade:${id}`, () => execute(i, id, client));
}

async function execute(i, id, client) {
  const tr = await Trade.findOneAndUpdate({ _id: id, status: 'open', 'a.confirmed': true, 'b.confirmed': true }, { status: 'done' }, { new: true });
  if (!tr) throw new UserError('A troca mudou antes de ser concluída. Confira e confirme de novo.', { icon: 'troca' });
  const rollback = async msg => { await Trade.updateOne({ _id: id }, { status: 'open', 'a.confirmed': false, 'b.confirmed': false }); throw new UserError(msg, { icon: 'troca' }); };
  const cfg = await getConfig(i.guildId);
  const [ta, tb] = await Promise.all([trainers.get(i.guildId, tr.a.userId), trainers.get(i.guildId, tr.b.userId)]);
  if (!ta || !tb) return rollback('Um dos treinadores não existe mais.');
  const ca = tr.a.creatureId ? await Creature.findOne({ _id: tr.a.creatureId, guildId: i.guildId, ownerId: ta.userId }) : null;
  const cb = tr.b.creatureId ? await Creature.findOne({ _id: tr.b.creatureId, guildId: i.guildId, ownerId: tb.userId }) : null;
  if ((tr.a.creatureId && !ca) || (tr.b.creatureId && !cb)) return rollback('Um dos primais oferecidos não está mais disponível.');
  if (ta.money < tr.a.money || tb.money < tr.b.money) return rollback('Um dos treinadores não tem mais as moedas oferecidas.');
  for (const [t, c] of [[ta, ca], [tb, cb]]) {
    if (!c) continue;
    if (c.location === 'daycare' || c.isEgg) return rollback(`**${creatures.nameOf(c)}** não pode ser trocado agora.`);
    if (await battles.activeBattleOf(i.guildId, t.userId)) return rollback(`**${t.name}** está em batalha. Termine antes de trocar.`);
    if (c.location === 'party') {
      const party = await creatures.party(i.guildId, t.userId);
      if (party.filter(x => !x.isEgg && String(x._id) !== String(c._id)).length < 1) return rollback(`**${t.name}** não pode trocar o único primal da equipe.`);
    }
  }
  const lines = [];
  const files = [];
  async function move(c, from, to) {
    const party = await creatures.party(i.guildId, to.userId);
    const toParty = party.length < creatures.PARTY_MAX;
    c.ownerId = to.userId; c.location = toParty ? 'party' : 'box'; c.slot = toParty ? party.length : 0; c.favorite = false;
    c.care.happiness = Math.max(30, c.care.happiness - 10); c.markModified('care');
    trainers.caught(to, c.speciesId);
    lines.push(`${e('troca')} **${creatures.nameOf(c)}** foi para **${to.name}** (${toParty ? 'equipe' : 'caixa'}).`);
    const evo = SPECIES[c.speciesId].evo;
    if (evo?.trade && !c.evolutionLock) {
      const r = await progress.doEvolve(c, to, evo.to, { arts: artMap(cfg), client, guildId: i.guildId });
      lines.push(...r.lines); files.push(...r.files);
    }
    await c.save();
    await creatures.normalizeSlots(i.guildId, from.userId);
  }
  if (ca) await move(ca, ta, tb);
  if (cb) await move(cb, tb, ta);
  if (tr.a.money) { ta.money -= tr.a.money; trainers.addMoney(tb, tr.a.money); lines.push(`${e('moedas')} **${fmt(tr.a.money)} moedas** para **${tb.name}**.`); }
  if (tr.b.money) { tb.money -= tr.b.money; trainers.addMoney(ta, tr.b.money); lines.push(`${e('moedas')} **${fmt(tr.b.money)} moedas** para **${ta.name}**.`); }
  ta.stats.trades = (ta.stats.trades || 0) + 1; tb.stats.trades = (tb.stats.trades || 0) + 1;
  await Promise.all([ta.save(), tb.save()]);
  log(client, i.guildId, 'troca', 'Troca concluída', [`<@${ta.userId}> e <@${tb.userId}>`, ...lines]);
  const p = await payload(i.guildId, tr, lines.join('\n'));
  if (files.length) { p.components[0].components.push(...files.map(f => ui.gallery(f.name))); p.files.push(...files.map(f => new (require('discord.js').AttachmentBuilder)(f.data, { name: f.name }))); }
  return ui.send(i, p);
}


async function component(i, { action, args }, client) {
  const id = args[0];
  switch (action) {
    case 'new': return pickPartner(i);
    case 'newu': return start(i, client);
    case 'acc': return accept(i, id);
    case 'dec': case 'cancel': return decline(i, id);
    case 'pick': return pickMenu(i, id);
    case 'offer': return offer(i, id, client);
    case 'money': return moneyModal(i, id);
    case 'moneym': return setMoney(i, id);
    case 'conf': return confirm(i, id, client);
  }
}

module.exports = { ns: 'tr', component, noDefer: new Set(['money']) };
