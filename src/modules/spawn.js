'use strict';
// Botões das aparições selvagens nos canais: batalhar, lançar cápsula rápida e ver no Códex.
const Spawn = require('../models/Spawn');
const { SPECIES, RARITY } = require('../data/species');
const { ITEMS } = require('../data/items');
const { ZONE, cityOf, levelCap } = require('../data/world');
const { fitToCap, MIN_LEVEL } = require('../engine/generate');
const { quickThrowChance } = require('../engine/capture');
const ui = require('../util/v2');
const { e, itemE } = require('../util/emojis');
const { UserError } = require('../util/errors');
const { getConfig } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const battles = require('../services/battles');
const spawner = require('../services/spawner');
const { log } = require('../services/logger');
const codex = require('./codex');

const LOCK_MS = 10 * 60_000;

// A aparição é a mesma para todos, mas cada treinador só recebe primais até o limite da sua cidade:
// acima do limite o primal se ajusta ao nível máximo dela; formas que só existem acima dele ficam bloqueadas.
function forTrainer(t, c) {
  const cap = levelCap(t);
  if ((MIN_LEVEL[c.speciesId] || 1) > cap) {
    throw new UserError(`**${SPECIES[c.speciesId].name}** é forte demais para quem está em **${cityOf(t).name}** (primais até o **Nv. ${cap}**). Vença o ginásio da cidade para avançar!`, { title: 'Acima do seu nível', icon: 'cadeado' });
  }
  return fitToCap(c, cap);
}

async function loadActive(id) {
  const sp = await Spawn.findById(id).catch(() => null);
  if (!sp || sp.status !== 'active') throw new UserError('Este primal já não está mais aqui.', { icon: 'fugir' });
  if (new Date(sp.expiresAt) < new Date() && !(sp.lockedBy && new Date(sp.lockedUntil) > new Date())) throw new UserError('O primal já fugiu.', { icon: 'fugir' });
  return sp;
}

async function fight(i, id, client) {
  const t = await trainers.requireTrainer(i);
  forTrainer(t, (await loadActive(id)).creature);
  await battles.ensureFree(i);
  await battles.playerTeam(i); // valida a equipe antes de reservar
  const now = new Date();
  const sp = await Spawn.findOneAndUpdate(
    { _id: id, status: 'active', $or: [{ lockedBy: null }, { lockedUntil: { $lt: now } }, { lockedBy: i.user.id }] },
    { lockedBy: i.user.id, lockedUntil: new Date(Date.now() + LOCK_MS) },
    { new: true }
  ).catch(() => null);
  if (!sp) throw new UserError('Outro treinador já está batalhando com este primal (ou ele foi embora).', { icon: 'batalha' });
  try {
    const doc = await battles.startWild(i, { creature: forTrainer(t, sp.creature.toObject ? sp.creature.toObject() : sp.creature), zone: sp.zone, spawnId: String(sp._id), source: 'spawn' });
    spawner.refreshSpawnMessage(client, sp).catch(() => {});
    return await battles.present(i, doc, { newMessage: true });
  } catch (err) {
    await Spawn.updateOne({ _id: sp._id, lockedBy: i.user.id }, { lockedBy: null, lockedUntil: null });
    throw err;
  }
}

async function throwMenu(i, id) {
  const t = await trainers.requireTrainer(i);
  const sp = await loadActive(id);
  const cfg = await getConfig(i.guildId);
  if (sp.attempts.includes(i.user.id)) throw new UserError('Você já tentou capturar este primal. Batalhe com ele para ter outra chance!', { icon: 'capsula' });
  const caps = Object.values(ITEMS).filter(it => it.kind === 'capsula' && trainers.itemCount(t, it.id) > 0);
  if (!caps.length) throw new UserError('Você não tem cápsulas. Compre na **Loja** da central (**/jogar**).', { icon: 'capsula' });
  const c = forTrainer(t, sp.creature.toObject ? sp.creature.toObject() : sp.creature);
  const opts = caps.map(it => {
    const ch = quickThrowChance(c.speciesId, c.level, it, cfg.economy.catchMult);
    return { label: `${it.name} ×${trainers.itemCount(t, it.id)}`, value: it.id, description: `Chance estimada: ${Math.round(ch * 100)}%`, icon: 'capsula' };
  });
  return i.followUp(ui.view(ui.container(
    ui.hero('capsula', `Capturar ${SPECIES[c.speciesId].name}`, `Nv. ${c.level} • ${RARITY[SPECIES[c.speciesId].rarity].name}`),
    c.level < sp.creature.level ? ui.text(`${e('cadeado')} Em **${cityOf(t).name}** você recebe primais até o **Nv. ${c.level}**: este chega para você nesse nível.`) : null,
    ui.text(`Lançar direto é rápido, mas o primal está com **PV cheio**. Só há **uma tentativa** por treinador — batalhar e enfraquecer aumenta muito a chance!`),
    ui.select(`s:qt:${i.user.id}:${sp._id}`, 'Escolha a cápsula', opts)
  ), { ephemeral: true }));
}

async function quickThrow(i, id, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const itemId = i.values?.[0];
  const it = ITEMS[itemId];
  if (!it || it.kind !== 'capsula') throw new UserError('Cápsula inválida.');
  forTrainer(t, (await loadActive(id)).creature);
  // reserva a tentativa de forma atômica
  const sp = await Spawn.findOneAndUpdate(
    { _id: id, status: 'active', attempts: { $ne: i.user.id }, $or: [{ lockedBy: null }, { lockedUntil: { $lt: new Date() } }, { lockedBy: i.user.id }] },
    { $push: { attempts: i.user.id } }, { new: true }
  ).catch(() => null);
  if (!sp) throw new UserError('Não dá para lançar agora: o primal está em batalha, já foi embora ou você já tentou.', { icon: 'capsula' });
  trainers.takeItem(t, itemId);
  const c = forTrainer(t, sp.creature.toObject ? sp.creature.toObject() : sp.creature);
  const chance = quickThrowChance(c.speciesId, c.level, it, cfg.economy.catchMult);
  const caught = Math.random() < chance;
  const name = SPECIES[c.speciesId].name;
  let lines;
  if (caught) {
    sp.status = 'captured'; sp.resolvedBy = i.user.id; await sp.save();
    const created = await creatures.give(i.guildId, i.user.id, c, { caughtWith: itemId, zone: sp.zone });
    trainers.caught(t, c.speciesId);
    t.stats.captures++;
    if (c.shiny) t.stats.shinies++;
    cfg.stats.captures++; cfg.save().catch(() => {});
    lines = `${e('brilho')} **Capturado!** ${name} entrou na sua ${created.location === 'party' ? 'equipe' : 'caixa'}!`;
    log(client, i.guildId, 'captura', 'Primal capturado', [`${e('perfil')} <@${i.user.id}> capturou **${name}** Nv. ${c.level}${c.shiny ? ` ${e('brilho')} **Brilhante**` : ''}`, `${itemE(itemId)} ${it.name} (lançamento direto) • ${ZONE[sp.zone]?.name || '—'}`]);
    if (c.shiny || ['lendario', 'mitico'].includes(SPECIES[c.speciesId].rarity)) log(client, i.guildId, 'raro', 'Captura especial!', [`<@${i.user.id}> capturou ${c.shiny ? 'um **brilhante** ' : ''}**${name}**!`]);
  } else if (Math.random() < 0.2) {
    sp.status = 'fled'; await sp.save();
    lines = `${e('fugir')} ${name} escapou da cápsula e **fugiu** para longe!`;
  } else {
    lines = `${e('desmaio')} ${name} escapou da cápsula! Batalhe com ele para tentar de novo.`;
  }
  trainers.seen(t, c.speciesId);
  await t.save();
  spawner.refreshSpawnMessage(client, sp).catch(() => {});
  return ui.send(i, ui.view(ui.container(
    ui.hero('capsula', caught ? 'Captura bem-sucedida!' : 'Não foi dessa vez', `${it.name} • chance de ${Math.round(chance * 100)}%`),
    ui.text(lines),
    caught ? ui.row(ui.btn(`m:team:${i.user.id}`, 'Ver equipe', { icon: 'grupo' })) : null
  ), { ephemeral: true }));
}

async function info(i, id) {
  const sp = await Spawn.findById(id).catch(() => null);
  if (!sp) throw new UserError('Aparição não encontrada.');
  const t = await trainers.get(i.guildId, i.user.id);
  if (t) { trainers.seen(t, sp.creature.speciesId); await t.save(); }
  else throw new UserError('Use **/jogar** para começar sua jornada e registrar primais no Códex!', { icon: 'broto' });
  return i.followUp(await codex.viewPayload(i, sp.creature.speciesId, { ephemeral: true }));
}

async function component(i, { action, args }, client) {
  switch (action) {
    case 'fight': return fight(i, args[0], client);
    case 'throw': return throwMenu(i, args[0]);
    case 'qt': return quickThrow(i, args[0], client);
    case 'info': return info(i, args[0]);
  }
}

module.exports = { ns: 's', commands: [], component };
