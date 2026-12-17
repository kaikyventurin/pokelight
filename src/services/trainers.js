'use strict';
const Trainer = require('../models/Trainer');
const { UserError } = require('../util/errors');
const { ITEMS } = require('../data/items');

async function get(guildId, userId) {
  const t = await Trainer.findOne({ guildId, userId });
  if (t?.regionMove) await require('./regions').finishMove(t); // viagem entre regiões interrompida por uma queda
  return t;
}

async function requireTrainer(i, userId = i.user.id) {
  const t = await get(i.guildId, userId);
  if (!t) {
    throw new UserError(userId === i.user.id
      ? 'Você ainda não começou sua jornada. Use **/jogar** para escolher seu primeiro primal!'
      : 'Esse usuário ainda não começou a jornada em Primalis.', { title: 'Jornada não iniciada', icon: 'broto' });
  }
  // novas missões a cada dia/semana: a "foto" das estatísticas é tirada na primeira ação do período
  if (userId === i.user.id) {
    const journey = require('./journey');
    if (journey.needsRoll(t)) {
      const cfg = await require('./guilds').getConfig(i.guildId);
      if (journey.roll(t, cfg)) await t.save();
    }
  }
  return t;
}

const itemCount = (t, id) => t.items?.get(id) || 0;
function addItem(t, id, qty = 1) {
  if (!ITEMS[id]) throw new Error(`Item inválido: ${id}`);
  const n = itemCount(t, id) + qty;
  if (n <= 0) t.items.delete(id); else t.items.set(id, n);
}
function takeItem(t, id, qty = 1) {
  if (itemCount(t, id) < qty) throw new UserError(`Você não tem **${ITEMS[id]?.name || id}** suficiente.`, { icon: 'mochila' });
  addItem(t, id, -qty);
}
function addMoney(t, amount) {
  t.money = Math.max(0, Math.floor((t.money || 0) + amount));
  if (amount > 0) t.stats.moneyEarned = (t.stats.moneyEarned || 0) + Math.floor(amount);
}
function spend(t, amount) {
  if ((t.money || 0) < amount) throw new UserError(`Você precisa de **${amount.toLocaleString('pt-BR')} moedas** (tem ${Number(t.money || 0).toLocaleString('pt-BR')}).`, { title: 'Moedas insuficientes', icon: 'moedas' });
  t.money -= amount;
}
function seen(t, speciesId) { if (!t.codex.seen.includes(speciesId)) t.codex.seen.push(speciesId); }
function caught(t, speciesId) { seen(t, speciesId); if (!t.codex.caught.includes(speciesId)) t.codex.caught.push(speciesId); }

module.exports = { get, requireTrainer, itemCount, addItem, takeItem, addMoney, spend, seen, caught };
