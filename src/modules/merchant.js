'use strict';
// Mercador Viajante (Central → Mais sistemas): ofertas novas todo dia, iguais para o servidor inteiro,
// com desconto em itens comuns e itens raros que a loja não vende. Cada oferta tem estoque por jogador.
const { ITEMS } = require('../data/items');
const scenes = require('../render/scenes');
const ui = require('../util/v2');
const { e, itemE } = require('../util/emojis');
const { fmt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig } = require('../services/guilds');
const trainers = require('../services/trainers');
const journey = require('../services/journey');
const { log } = require('../services/logger');
const { menuBtn } = require('./common');

// ofertas comuns: desconto sobre o preço da loja
const COMMON = [
  { id: 'ultra_capsula', off: 0.25, stock: 5 }, { id: 'super_capsula', off: 0.3, stock: 8 },
  { id: 'hiper_pocao', off: 0.3, stock: 5 }, { id: 'pocao_maxima', off: 0.2, stock: 3 },
  { id: 'doce_estelar', off: 0.3, stock: 4 }, { id: 'banquete', off: 0.25, stock: 3 },
  { id: 'cafe_forte', off: 0.35, stock: 5 }, { id: 'elixir', off: 0.25, stock: 3 },
  { id: 'cristal_igneo', off: 0.2, stock: 1 }, { id: 'cristal_marinho', off: 0.2, stock: 1 },
  { id: 'cristal_trovao', off: 0.2, stock: 1 }, { id: 'cristal_solar', off: 0.2, stock: 1 },
  { id: 'cristal_lunar', off: 0.2, stock: 1 }, { id: 'cristal_glacial', off: 0.2, stock: 1 }
];
// ofertas raras: itens que a loja não vende (preço fixo)
const RARE = [
  { id: 'fruto_ancestral', price: 3900, stock: 1 }, { id: 'essencia_genetica', price: 9000, stock: 1 },
  { id: 'pergaminho_temperamento', price: 4500, stock: 1 }, { id: 'amuleto_sorte', price: 2500, stock: 2 },
  { id: 'ovo_misterioso', price: 7000, stock: 1 }, { id: 'reviver_max', price: 3500, stock: 2 }
];
const MASTER = { id: 'capsula_mestra', price: 60000, stock: 1 };

function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

// 3 comuns + 1 rara (às vezes a Cápsula Mestra) por dia e por servidor
function dealsFor(guildId, day = journey.dayKey()) {
  const rnd = seeded(`${guildId}:merchant:${day}`);
  const pool = COMMON.filter(d => ITEMS[d.id]);
  const picked = [];
  while (picked.length < 3 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const rare = rnd() < 0.06 ? MASTER : RARE[Math.floor(rnd() * RARE.length)];
  return [...picked, rare].filter(d => ITEMS[d.id]).map((d, n) => {
    const base = ITEMS[d.id].price || d.price;
    const price = d.price || Math.max(1, Math.round((base * (1 - d.off)) / 10) * 10);
    return { n, id: d.id, price, base: d.price ? null : base, off: d.off || 0, stock: d.stock, rare: !d.off };
  });
}

function syncDay(t) {
  const day = journey.dayKey();
  if (t.merchant?.day !== day) { t.merchant = { day, bought: {} }; return true; }
  return false;
}
const boughtOf = (t, n) => (t.merchant?.bought?.get ? t.merchant.bought.get(String(n)) : t.merchant?.bought?.[n]) || 0;

async function requireOn(i) {
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.shop) throw new UserError('A loja está desativada neste servidor, e o mercador não passa por aqui.', { icon: 'cadeado' });
  return cfg;
}

async function home(i, notice) {
  const t = await trainers.requireTrainer(i);
  await requireOn(i);
  if (syncDay(t)) await t.save();
  const uid = i.user.id;
  const deals = dealsFor(i.guildId);
  const img = await scenes.shopCard(deals.map(d => d.id), {
    title: 'MERCADOR VIAJANTE', money: t.money, mode: 'buy',
    prices: Object.fromEntries(deals.map(d => [d.id, d.price])),
    tags: Object.fromEntries(deals.map(d => [d.id, d.rare ? 'RARO' : `-${Math.round(d.off * 100)}%`]))
  });
  const leaves = journey.missions(t).dayEndsAt;
  const rows = deals.map(d => {
    const it = ITEMS[d.id];
    const left = Math.max(0, d.stock - boughtOf(t, d.n));
    const price = d.base ? `~~${fmt(d.base)}~~ **${fmt(d.price)}** moedas` : `**${fmt(d.price)}** moedas`;
    return ui.item(
      [`${itemE(d.id)} **${it.name}**${d.rare ? ` ${e('brilho')}` : ''} — ${price}`, `-# ${it.desc} • ${left ? `restam **${left}** para você hoje` : 'esgotado para você hoje'}`],
      ui.btn(`mc:buy:${uid}:${d.n}`, left ? 'Comprar' : 'Esgotado', { style: d.rare ? 'success' : 'primary', icon: 'moedas', disabled: !left || t.money < d.price })
    );
  });
  return ui.send(i, ui.view(ui.container(
    ui.hero('mercador', 'Mercador Viajante', `Novas ofertas todo dia • ele parte ${ts(leaves)}`),
    notice ? ui.text(notice) : null,
    ui.gallery('mercador.png'),
    ui.fields([['moedas', 'Seu saldo', `${fmt(t.money)} moedas`]]),
    ui.sep(),
    ...rows,
    ...ui.footer(ui.btn(`sh:shop:${uid}:capsula`, 'Loja', { icon: 'loja' }), ui.btn(`sh:bag:${uid}:capsula`, 'Mochila', { icon: 'mochila' }), menuBtn(uid))
  ), { files: [ui.file(img, 'mercador.png')] }));
}

async function buy(i, n, client) {
  const t = await trainers.requireTrainer(i);
  await requireOn(i);
  syncDay(t);
  const d = dealsFor(i.guildId)[Number(n)];
  if (!d) throw new UserError('Essa oferta não existe mais. O mercador trocou o estoque.', { icon: 'relogio' });
  if (boughtOf(t, d.n) >= d.stock) throw new UserError('Você já levou todo o estoque desta oferta hoje.', { icon: 'mercador' });
  trainers.spend(t, d.price);
  trainers.addItem(t, d.id, 1);
  t.merchant.bought.set(String(d.n), boughtOf(t, d.n) + 1);
  t.markModified('merchant');
  await t.save();
  log(client, i.guildId, 'loja', 'Mercador Viajante', [`<@${t.userId}> comprou **${ITEMS[d.id].name}** por ${fmt(d.price)} moedas.`]);
  return home(i, `${e('sim')} Você comprou **${ITEMS[d.id].name}** por **${fmt(d.price)} moedas**.`);
}

async function component(i, { action, args }, client) {
  switch (action) {
    case 'home': return home(i);
    case 'buy': return buy(i, args[0], client);
  }
}

module.exports = { ns: 'mc', component, dealsFor };
