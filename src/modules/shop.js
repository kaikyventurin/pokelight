'use strict';
// Loja e mochila (pela central do /jogar): compra, venda e uso de itens.
const { ITEMS, CATEGORIES } = require('../data/items');
const { SPECIES } = require('../data/species');
const scenes = require('../render/scenes');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, itemE, CAT_ICON } = require('../util/emojis');
const { fmt, clampInt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const progress = require('../services/progress');
const { log } = require('../services/logger');
const { menuBtn, creatureOptions } = require('./common');

const CATS = Object.keys(CATEGORIES);
const catOf = it => (it.category === 'cuidado' ? 'cura' : it.category);
const forSale = cat => Object.values(ITEMS).filter(it => it.price > 0 && catOf(it) === cat);
const owned = (t, cat) => Object.values(ITEMS).filter(it => trainers.itemCount(t, it.id) > 0 && (!cat || catOf(it) === cat));

async function requireShop(i) {
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.shop) throw new UserError('A loja está desativada neste servidor.', { icon: 'cadeado' });
  return cfg;
}

function tabs(uid, mode, cat) {
  return ui.row(
    ui.btn(`sh:shop:${uid}:${cat}`, 'Comprar', { style: mode === 'buy' ? 'primary' : 'secondary', icon: 'loja' }),
    ui.btn(`sh:sell:${uid}:${cat}`, 'Vender', { style: mode === 'sell' ? 'primary' : 'secondary', icon: 'moedas' }),
    ui.btn(`sh:bag:${uid}:${cat}`, 'Mochila', { style: mode === 'bag' ? 'primary' : 'secondary', icon: 'mochila' }),
    menuBtn(uid)
  );
}
const catSelect = (uid, mode, cat) => ui.select(`sh:${mode === 'buy' ? 'shop' : mode}:${uid}`, 'Categoria', CATS.map(k => ({ label: CATEGORIES[k].name, value: k, icon: CAT_ICON[k], default: k === cat })));

async function list(i, mode, cat, notice) {
  const t = await trainers.requireTrainer(i);
  if (mode !== 'bag') await requireShop(i);
  cat = CATS.includes(cat) ? cat : 'capsula';
  const uid = i.user.id;
  const items = mode === 'buy' ? forSale(cat) : mode === 'sell' ? owned(t, cat).filter(it => it.sell > 0) : owned(t, cat);
  const counts = Object.fromEntries(items.map(it => [it.id, trainers.itemCount(t, it.id)]));
  const titles = { buy: 'LOJA PRIMAL', sell: 'VENDER ITENS', bag: 'MOCHILA' };
  const img = items.length ? await scenes.shopCard(items.map(it => it.id), { title: `${titles[mode]}  •  ${CATEGORIES[cat].name.toUpperCase()}`, money: t.money, mode, counts }) : null;
  const empty = { buy: 'Nada à venda nesta categoria.', sell: 'Você não tem itens vendáveis nesta categoria.', bag: 'Nenhum item desta categoria na mochila.' }[mode];
  return ui.send(i, ui.view(ui.container(
    ui.header(mode === 'bag' ? 'mochila' : 'loja', { buy: 'Loja Primal', sell: 'Vender itens', bag: 'Mochila' }[mode], `${CATEGORIES[cat].name} • Saldo: ${fmt(t.money)} moedas`),
    notice ? ui.text(notice) : null,
    img ? ui.gallery('loja.png') : ui.text(`${e('info')} ${empty}`),
    catSelect(uid, mode, cat),
    items.length ? ui.select(`sh:pick:${uid}:${mode}`, mode === 'buy' ? 'Escolha um item para comprar' : mode === 'sell' ? 'Escolha um item para vender' : 'Escolha um item para ver ou usar',
      items.map(it => ({ label: `${it.name}${mode === 'buy' ? ` — ${fmt(it.price)}` : ` ×${counts[it.id]}`}`, value: it.id, description: mode === 'sell' ? `Vende por ${fmt(it.sell)} cada` : it.desc }))) : null,
    tabs(uid, mode, cat)
  ), { files: img ? [ui.file(img, 'loja.png')] : [] }));
}

async function itemView(i, mode, id, notice) {
  const t = await trainers.requireTrainer(i);
  const it = ITEMS[id];
  if (!it) throw new UserError('Item inválido.');
  const uid = i.user.id;
  const have = trainers.itemCount(t, id);
  const cat = catOf(it);
  let rows = [];
  if (mode === 'buy') {
    if (!(it.price > 0)) throw new UserError('Este item não está à venda.');
    rows = [ui.row(...[1, 5, 10, 25].map(q => ui.btn(`sh:buy:${uid}:${id}:${q}`, `Comprar ${q} (${fmt(it.price * q)})`, { style: q === 1 ? 'primary' : 'secondary', icon: 'moedas', disabled: t.money < it.price * q })), ui.btn(`sh:qty:${uid}:buy:${id}`, 'Outra qtd.', { icon: 'editar' }))];
  } else if (mode === 'sell') {
    rows = [ui.row(...[1, 5].filter(q => q <= have).map(q => ui.btn(`sh:sellok:${uid}:${id}:${q}`, `Vender ${q} (+${fmt(it.sell * q)})`, { icon: 'moedas' })), have ? ui.btn(`sh:sellok:${uid}:${id}:${have}`, `Vender todos (+${fmt(it.sell * have)})`, { style: 'danger', icon: 'moedas' }) : null, ui.btn(`sh:qty:${uid}:sell:${id}`, 'Outra qtd.', { icon: 'editar' }))];
  } else {
    const actions = [];
    if (have > 0 && progress.usableOnCreature(id)) actions.push(ui.btn(`sh:useon:${uid}:${id}`, 'Usar em um primal', { style: 'primary', icon: 'pata' }));
    if (have > 0 && id === 'ovo_misterioso') actions.push(ui.btn(`sh:egg:${uid}`, 'Abrir o ovo', { style: 'success', icon: 'ovo' }));
    if (it.kind === 'capsula') actions.push(ui.btn(`x:home:${uid}`, 'Explorar e capturar', { style: 'primary', icon: 'explorar' }));
    rows = [actions.length ? ui.row(...actions) : null];
  }
  return ui.send(i, ui.view(ui.container(
    ui.header('pacote', it.name, `${CATEGORIES[cat].name} • Você tem ${fmt(have)}`),
    notice ? ui.text(notice) : null,
    ui.text([
      `${itemE(id)} ${it.desc}`,
      it.price > 0 ? `${e('moedas')} Preço: **${fmt(it.price)}** • Venda: **${fmt(it.sell)}**` : it.sell > 0 ? `${e('moedas')} Venda: **${fmt(it.sell)}** (não é vendido na loja)` : `${e('brilho')} Item raro: não pode ser comprado nem vendido.`,
      `${e('moedas')} Saldo: **${fmt(t.money)}**`
    ].join('\n')),
    ui.sep(),
    ...rows,
    ui.row(ui.btn(`sh:${mode === 'buy' ? 'shop' : mode}:${uid}:${cat}`, 'Voltar', { icon: 'voltar' }), menuBtn(uid))
  )));
}

async function buy(i, id, qty, client) {
  await requireShop(i);
  const t = await trainers.requireTrainer(i);
  const it = ITEMS[id];
  if (!it || !(it.price > 0)) throw new UserError('Este item não está à venda.');
  qty = clampInt(qty, 1, 999, 1);
  trainers.spend(t, it.price * qty);
  trainers.addItem(t, id, qty);
  await t.save();
  log(client, i.guildId, 'loja', 'Compra', [`<@${t.userId}> comprou **${qty}× ${it.name}** por ${fmt(it.price * qty)} moedas.`]);
  return itemView(i, 'buy', id, `${e('sim')} Você comprou **${qty}× ${it.name}** por **${fmt(it.price * qty)} moedas**.`);
}

async function sell(i, id, qty, client) {
  await requireShop(i);
  const t = await trainers.requireTrainer(i);
  const it = ITEMS[id];
  if (!it || !(it.sell > 0)) throw new UserError('Este item não pode ser vendido.');
  qty = clampInt(qty, 1, 9999, 1);
  trainers.takeItem(t, id, qty);
  trainers.addMoney(t, it.sell * qty);
  await t.save();
  log(client, i.guildId, 'loja', 'Venda', [`<@${t.userId}> vendeu **${qty}× ${it.name}** por ${fmt(it.sell * qty)} moedas.`]);
  if (trainers.itemCount(t, id) <= 0) return list(i, 'sell', catOf(it), `${e('sim')} Vendido! **+${fmt(it.sell * qty)} moedas**.`);
  return itemView(i, 'sell', id, `${e('sim')} Vendido! **+${fmt(it.sell * qty)} moedas**.`);
}

function qtyModal(i, mode, id) {
  return i.showModal(ui.modal(`sh:qtym:${i.user.id}:${mode}:${id}`, mode === 'buy' ? 'Comprar' : 'Vender', ui.input('qtd', `Quantidade de ${ITEMS[id]?.name || 'itens'}`, { max: 4, placeholder: 'Ex.: 12' })));
}

async function useOnMenu(i, id) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const list = (await creatures.party(i.guildId, uid)).filter(c => !c.isEgg).map(c => creatures.refreshCare(c));
  const ok = list.filter(c => !progress.itemEffect(c, id));
  return ui.send(i, ui.view(ui.container(
    ui.header('mochila', `Usar ${ITEMS[id].name}`, `Você tem ${trainers.itemCount(t, id)}`),
    ok.length ? ui.select(`sh:useok:${uid}:${id}`, 'Em qual primal da equipe?', creatureOptions(ok)) : ui.text(`${e('info')} Nenhum primal da sua equipe pode receber este item agora.`),
    ui.text('-# Para usar em primais da caixa, abra a ficha dele e use **Usar item**.'),
    ui.row(ui.btn(`sh:pick:${uid}:bag:${id}`, 'Voltar', { icon: 'voltar' }), menuBtn(uid))
  )));
}

async function useOn(i, id, cid, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const c = creatures.refreshCare(await creatures.getOwned(i, cid));
  const r = await progress.useOnCreature(c, t, id, { arts: artMap(cfg), client, guildId: i.guildId });
  await Promise.all([c.save(), t.save()]);
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('mochila', `${ITEMS[id].name} usado`, creatures.nameOf(c)),
    ui.text(r.lines.join('\n')),
    ...r.files.map(f => ui.gallery(f.name)),
    ui.row(
      trainers.itemCount(t, id) > 0 ? ui.btn(`sh:useon:${uid}:${id}`, 'Usar outro', { icon: 'mochila' }) : null,
      ui.btn(`c:view:${uid}:${c._id}`, 'Ver ficha', { icon: 'perfil' }),
      ui.btn(`sh:bag:${uid}:${catOf(ITEMS[id])}`, 'Mochila', { icon: 'voltar' }),
      menuBtn(uid)
    )
  ), { files: r.files }));
}

async function openEgg(i, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  trainers.takeItem(t, 'ovo_misterioso');
  const sid = progress.mysteryEggSpecies();
  const egg = await creatures.give(i.guildId, i.user.id, progress.eggData(sid, { shinyRate: Math.max(1, Math.floor(cfg.spawn.shinyRate / 2)), hatchMult: cfg.economy.hatchMult }));
  await t.save();
  log(client, i.guildId, 'ovo', 'Ovo Misterioso', [`<@${t.userId}> abriu um Ovo Misterioso.`]);
  const img = await cards.messageCard('OVO MISTERIOSO', ['Algo se mexe lá dentro...', `Choca em cerca de ${Math.ceil((new Date(egg.hatchAt) - Date.now()) / 60000)} minutos`, `Foi para a ${egg.location === 'party' ? 'equipe' : 'caixa'}`], { icon: 'egg' });
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('ovo', 'Ovo Misterioso', `Pode ser qualquer primal (${Object.keys(SPECIES).length} espécies)!`),
    ui.gallery('ovo.png'),
    ui.text(`${e('ovo')} O ovo choca ${ts(egg.hatchAt)}. Acompanhe no **Criadouro**.`),
    ui.row(ui.btn(`d:home:${uid}`, 'Criadouro', { style: 'primary', icon: 'ovo' }), ui.btn(`sh:bag:${uid}:especial`, 'Mochila', { icon: 'mochila' }), menuBtn(uid))
  ), { files: [ui.file(img, 'ovo.png')] }));
}


async function component(i, { action, args }, client) {
  const val = i.values?.[0];
  switch (action) {
    case 'shop': return list(i, 'buy', val || args[0]);
    case 'sell': return list(i, 'sell', val || args[0]);
    case 'bag': return list(i, 'bag', val || args[0]);
    case 'pick': return itemView(i, args[0], val || args[1]);
    case 'buy': return buy(i, args[0], args[1], client);
    case 'sellok': return sell(i, args[0], args[1], client);
    case 'qty': return qtyModal(i, args[0], args[1]);
    case 'qtym': { const q = ui.field(i, 'qtd'); return args[0] === 'buy' ? buy(i, args[1], q, client) : sell(i, args[1], q, client); }
    case 'useon': return useOnMenu(i, args[0]);
    case 'useok': return useOn(i, args[0], val, client);
    case 'egg': return openEgg(i, client);
  }
}

module.exports = { ns: 'sh', component, noDefer: new Set(['qty']) };
