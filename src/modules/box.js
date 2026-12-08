'use strict';
// Caixa (pela central do /jogar) — armazenamento de primais (páginas de 30), depósito e retirada.
const Creature = require('../models/Creature');
const scenes = require('../render/scenes');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const { menuBtn, creatureOptions } = require('./common');

async function page(i, n = 0, notice) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const uid = i.user.id;
  const total = await creatures.boxCount(i.guildId, uid);
  const pages = Math.max(1, Math.ceil(total / creatures.BOX_SIZE));
  n = Math.max(0, Math.min(pages - 1, Number(n) || 0));
  const list = await creatures.box(i.guildId, uid, n);
  for (const c of list) creatures.refreshCare(c);
  const img = await scenes.boxCard(list.map(c => c.toObject()), { page: n, pages, total, title: t.boxNames?.[n] || `Caixa de ${t.name}`, arts: artMap(cfg) });
  const opts = creatureOptions(list);
  return ui.send(i, ui.view(ui.container(
    ui.header('caixa', 'Caixa de armazenamento', `Página ${n + 1}/${pages} • ${total} primais guardados`),
    notice ? ui.text(notice) : null,
    ui.gallery('caixa.png'),
    opts.length ? ui.select(`c:sel:${uid}:a`, 'Abrir a ficha de um primal', opts.slice(0, 25)) : ui.text(`${e('info')} Esta página está vazia. Primais capturados com a equipe cheia vêm para cá.`),
    opts.length > 25 ? ui.select(`c:sel:${uid}:b`, 'Mais primais desta página', opts.slice(25)) : null,
    ui.row(
      ui.btn(`bx:page:${uid}:${n - 1}`, 'Anterior', { icon: 'ant', disabled: n <= 0 }),
      ui.btn(`bx:page:${uid}:${n + 1}`, 'Próxima', { icon: 'prox', disabled: n >= pages - 1 }),
      ui.btn(`bx:dep:${uid}`, 'Guardar da equipe', { icon: 'menos' }),
      ui.btn(`bx:wd:${uid}:${n}`, 'Levar para a equipe', { style: 'primary', icon: 'mais', disabled: !list.length }),
      ui.btn(`bx:name:${uid}:${n}`, 'Nomear caixa', { icon: 'etiqueta' })
    ),
    ui.row(ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), menuBtn(uid))
  ), { files: [ui.file(img, 'caixa.png')] }));
}

async function depositMenu(i) {
  await trainers.requireTrainer(i);
  const uid = i.user.id;
  const party = await creatures.party(i.guildId, uid);
  return ui.send(i, ui.view(ui.container(
    ui.header('caixa', 'Guardar na caixa', 'Escolha quem sai da equipe'),
    ui.select(`bx:depok:${uid}`, 'Primais da equipe', creatureOptions(party), { max: Math.max(1, party.length - 1) }),
    ui.text('-# Você pode escolher vários. Pelo menos um primal precisa ficar na equipe.'),
    ui.row(ui.btn(`bx:page:${uid}:0`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function deposit(i) {
  const uid = i.user.id;
  const ids = (i.values || []).filter(v => v !== 'none');
  const party = await creatures.party(i.guildId, uid);
  const staying = party.filter(c => !c.isEgg && !ids.includes(String(c._id)));
  if (!staying.length) throw new UserError('Pelo menos um primal (que não seja ovo) precisa ficar na equipe.', { icon: 'grupo' });
  await Creature.updateMany({ _id: { $in: ids }, guildId: i.guildId, ownerId: uid, location: 'party' }, { location: 'box', slot: 0 });
  await creatures.normalizeSlots(i.guildId, uid);
  return page(i, 0, `${e('sim')} ${ids.length} primal(is) guardado(s) na caixa.`);
}

async function withdrawMenu(i, n) {
  const uid = i.user.id;
  const party = await creatures.party(i.guildId, uid);
  const free = creatures.PARTY_MAX - party.length;
  if (free <= 0) throw new UserError('Sua equipe já tem 6 primais. Guarde algum antes.', { icon: 'grupo' });
  const list = await creatures.box(i.guildId, uid, Number(n) || 0);
  return ui.send(i, ui.view(ui.container(
    ui.header('grupo', 'Levar para a equipe', `${free} vaga(s) livre(s)`),
    ui.select(`bx:wdok:${uid}:${n}`, 'Primais desta página', creatureOptions(list).slice(0, 25), { max: Math.min(free, list.length) }),
    ui.row(ui.btn(`bx:page:${uid}:${n}`, 'Voltar', { icon: 'voltar' }))
  )));
}

async function withdraw(i, n) {
  const uid = i.user.id;
  const ids = (i.values || []).filter(v => v !== 'none');
  const party = await creatures.party(i.guildId, uid);
  if (party.length + ids.length > creatures.PARTY_MAX) throw new UserError('Não há vagas suficientes na equipe.', { icon: 'grupo' });
  let slot = party.length;
  for (const id of ids) await Creature.updateOne({ _id: id, guildId: i.guildId, ownerId: uid, location: 'box' }, { location: 'party', slot: slot++ });
  return page(i, n, `${e('sim')} ${ids.length} primal(is) entrou(aram) na equipe.`);
}

async function nameModal(i, n) {
  const t = await trainers.requireTrainer(i);
  return i.showModal(ui.modal(`bx:namem:${i.user.id}:${n}`, 'Nomear caixa', ui.input('nome', 'Nome da caixa', { value: t.boxNames?.[n] || '', max: 24, required: false })));
}

async function rename(i, n) {
  const t = await trainers.requireTrainer(i);
  const names = [...(t.boxNames || [])];
  names[Number(n)] = String(ui.field(i, 'nome') || '').replace(/[<>@*_~`|#\\]/g, '').trim().slice(0, 24);
  t.boxNames = names.map(x => x || '');
  await t.save();
  return page(i, n, `${e('etiqueta')} Caixa renomeada.`);
}

async function component(i, { action, args }) {
  switch (action) {
    case 'page': return page(i, args[0]);
    case 'dep': return depositMenu(i);
    case 'depok': return deposit(i);
    case 'wd': return withdrawMenu(i, args[0]);
    case 'wdok': return withdraw(i, args[0]);
    case 'name': return nameModal(i, args[0]);
    case 'namem': return rename(i, args[0]);
  }
}

module.exports = { ns: 'bx', component, noDefer: new Set(['name']), page };
