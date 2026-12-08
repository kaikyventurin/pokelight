'use strict';
// Expedição (pela central do /jogar) — envia um primal para caçar recursos numa zona (resultado imediato, recarga por primal).
const Spawn = require('../models/Spawn');
const { ZONES, ZONE } = require('../data/world');
const { ITEMS } = require('../data/items');
const { SPECIES } = require('../data/species');
const { wildFor, weighted, randInt } = require('../engine/generate');
const { canAct, clamp } = require('../engine/care');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const progress = require('../services/progress');
const battles = require('../services/battles');
const { log } = require('../services/logger');
const { menuBtn, creatureOptions } = require('./common');
const { zoneOptions } = require('./explore');

const FOODS = ['baga_doce', 'pao_mel', 'peixe_assado', 'ensopado', 'banquete', 'doce_estelar', 'cafe_forte'];

function cooldownLeft(c, cfg) {
  const last = c.care?.lastExpedition;
  return last ? Math.max(0, new Date(last).getTime() + cfg.economy.expeditionCooldown * 60_000 - Date.now()) : 0;
}

async function requireOn(i) {
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.expedition) throw new UserError('As expedições estão desativadas neste servidor.', { icon: 'cadeado' });
  return cfg;
}

async function home(i, notice) {
  const t = await trainers.requireTrainer(i);
  const cfg = await requireOn(i);
  const uid = i.user.id;
  const party = (await creatures.party(i.guildId, uid)).filter(c => !c.isEgg).map(c => creatures.refreshCare(c));
  const status = party.map(c => {
    const left = cooldownLeft(c, cfg);
    const why = canAct(c.care, { energy: 25, hunger: 20 }) || (c.hp <= 0 ? 'está desmaiado' : null);
    return `${e('pata')} **${creatures.nameOf(c)}** Nv. ${c.level} — ${left ? `descansando, volta ${ts(Date.now() + left)}` : why ? why : '**pronto para partir!**'}`;
  });
  return ui.send(i, ui.view(ui.container(
    ui.header('acampamento', 'Expedições', `${t.badges.length}/8 insígnias • recarga de ${cfg.economy.expeditionCooldown} min por primal`),
    notice ? ui.text(notice) : null,
    ui.text('Envie um primal para caçar numa zona. Ele volta na hora com **moedas**, **XP**, **comidas** e às vezes **itens raros** — ou até um primal selvagem atrás dele!\n-# Gasta 25 de energia e 18 de fome. Zonas acima do nível do primal são arriscadas.'),
    ui.text(status.join('\n') || 'Sua equipe está vazia.'),
    ui.sep(),
    party.length ? ui.select(`ex:cre:${uid}`, 'Escolha o primal da expedição', creatureOptions(party)) : null,
    ui.row(ui.btn(`c:pick:${uid}`, 'Cuidar dos primais', { icon: 'coracao' }), menuBtn(uid))
  )));
}

async function chooseZone(i, cid) {
  const t = await trainers.requireTrainer(i);
  const cfg = await requireOn(i);
  const c = creatures.refreshCare(await creatures.getOwned(i, cid));
  const uid = i.user.id;
  const left = cooldownLeft(c, cfg);
  return ui.send(i, ui.view(ui.container(
    ui.header('mapa', `Para onde ${creatures.nameOf(c)} vai?`, `Nv. ${c.level} • Energia ${c.care.energy}% • Fome ${c.care.hunger}%`),
    left ? ui.text(`${e('relogio')} **${creatures.nameOf(c)}** ainda está descansando da última aventura. Disponível ${ts(Date.now() + left)}.`) : null,
    ui.select(`ex:go:${uid}:${cid}`, 'Escolha a zona', zoneOptions(t, c.care.lastZone)),
    ui.row(ui.btn(`ex:home:${uid}`, 'Trocar de primal', { icon: 'voltar' }), menuBtn(uid))
  )));
}

async function go(i, cid, zoneId, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await requireOn(i);
  const zone = ZONE[zoneId];
  if (!zone) throw new UserError('Zona inválida.');
  if (t.badges.length < zone.badges) throw new UserError(`**${zone.name}** requer **${zone.badges} insígnia(s)**.`, { icon: 'cadeado' });
  const c = creatures.refreshCare(await creatures.getOwned(i, cid));
  if (c.isEgg) throw new UserError('Ovos não saem em expedições.');
  const left = cooldownLeft(c, cfg);
  if (left) throw new UserError(`**${creatures.nameOf(c)}** ainda está descansando da última aventura. Disponível ${ts(Date.now() + left)}.`, { title: 'Descansando', icon: 'relogio' });
  if (c.hp <= 0) throw new UserError(`**${creatures.nameOf(c)}** está desmaiado. Cure-o no Centro de Cura.`, { icon: 'cura' });
  const why = canAct(c.care, { energy: 25, hunger: 20 });
  if (why) throw new UserError(`**${creatures.nameOf(c)}** ${why}.`, { title: 'Não pode partir agora', icon: 'acampamento' });
  const active = await battles.activeBattleOf(i.guildId, i.user.id);
  if (active?.state?.sides?.[0]?.team?.some(b => b.cid === String(c._id))) throw new UserError('Esse primal está em batalha agora.', { icon: 'batalha' });

  // resultado
  const st = creatures.statsOf(c);
  const risky = c.level < zone.levels[0] - 3;
  const injured = risky && Math.random() < 0.55;
  const mult = injured ? 0.5 : c.care.happiness >= 80 ? 1.2 : 1;
  let coins = Math.floor(randInt(5 + zone.badges * 10, 25 + zone.badges * 28) * mult * cfg.economy.moneyMult);
  const lucky = trainers.itemCount(t, 'amuleto_sorte') > 0;
  if (lucky) { trainers.takeItem(t, 'amuleto_sorte'); coins = Math.floor(coins * 1.5); }
  const xp = Math.floor((zone.levels[1] * 9 + 40) * (0.8 + Math.random() * 0.4) * mult * cfg.economy.xpMult);
  const foodLoot = zone.loot.filter(([id]) => FOODS.includes(id));
  const foodPool = foodLoot.length ? foodLoot : [['baga_doce', 50], ['pao_mel', 30]];
  const foods = new Map();
  const nFood = injured ? randInt(0, 1) : randInt(1, 3);
  for (let n = 0; n < nFood; n++) { const id = weighted(foodPool); foods.set(id, (foods.get(id) || 0) + 1); }
  const items = new Map();
  for (const [id, chance] of zone.loot) {
    if (FOODS.includes(id) || !ITEMS[id]) continue;
    if (Math.random() * 100 < chance * (injured ? 0.4 : 0.6)) items.set(id, (items.get(id) || 0) + 1);
  }
  for (const [id, q] of [...foods, ...items]) trainers.addItem(t, id, q);
  trainers.addMoney(t, coins);

  c.care.energy = clamp(c.care.energy - 25);
  c.care.hunger = clamp(c.care.hunger - 18);
  c.care.happiness = clamp(c.care.happiness + (injured ? -6 : 3));
  c.care.lastExpedition = new Date();
  c.care.lastZone = zone.id;
  if (injured) { c.hp = Math.max(1, c.hp - Math.floor(st.hp * 0.4)); c.care.health = clamp(c.care.health - 15); }
  c.markModified('care');
  c.record.expeditions = (c.record.expeditions || 0) + 1;
  t.stats.expeditions = (t.stats.expeditions || 0) + 1;
  const r = await progress.grantXp(c, t, xp, { arts: artMap(cfg), client, guildId: i.guildId });

  // encontro: um selvagem seguiu o primal
  let encounter = null; let spawn = null;
  if (!injured && Math.random() < 0.12) {
    encounter = wildFor(zone.id, { shinyRate: cfg.spawn.shinyRate, legendaries: false }).creature;
    spawn = await Spawn.create({ guildId: i.guildId, channelId: i.channelId, private: true, zone: zone.id, creature: encounter, lockedBy: i.user.id, lockedUntil: new Date(Date.now() + 15 * 60_000), expiresAt: new Date(Date.now() + 15 * 60_000) });
  }
  await Promise.all([c.save(), t.save()]);

  const img = await cards.expeditionCard({
    zone: zone.id, creature: c.toObject(), coins, balance: t.money, xp, levelUp: r.levelUp,
    foods: [...foods], items: [...items], ownerName: t.name, encounter, injured
  }, { art: artMap(cfg)[c.speciesId] });
  const uid = i.user.id;
  const rare = [...items.keys()].filter(id => ['capsula_mestra', 'fruto_ancestral', 'essencia_genetica', 'ovo_misterioso', 'pergaminho_temperamento', 'amuleto_sorte'].includes(id));
  if (rare.length) log(client, i.guildId, 'expedicao', 'Achado raro em expedição', [`<@${uid}> encontrou ${rare.map(id => `**${ITEMS[id].name}**`).join(', ')} em ${zone.name}.`]);
  const lines = [
    `${e('perfil')} Explorador: <@${uid}>  •  ${e('pata')} Primal: **${creatures.nameOf(c)}** (Nv. ${c.level})  •  ${e('relogio')} Próx. expedição: ${ts(Date.now() + cfg.economy.expeditionCooldown * 60_000)}`,
    lucky ? `${e('trevo')} O Amuleto da Sorte deu **+50%** de moedas!` : null,
    injured ? `${e('alerta')} **${zone.name}** era perigosa demais: ele voltou ferido. Cure-o e alimente-o.` : null,
    ...r.lines
  ].filter(Boolean);
  return ui.send(i, ui.view(ui.container(
    ui.header('acampamento', `Expedição — ${zone.name}`, `${SPECIES[c.speciesId].name} voltou da caçada`),
    ui.gallery('expedicao.png'),
    ...r.files.map(f => ui.gallery(f.name)),
    ui.text(lines.join('\n')),
    ui.sep(),
    encounter ? ui.row(ui.btn(`ex:fight:${uid}:${spawn._id}`, `Batalhar com ${SPECIES[encounter.speciesId].name}`, { style: 'success', icon: 'batalha' })) : null,
    ui.row(
      ui.btn(`ex:home:${uid}`, 'Outra expedição', { style: 'primary', icon: 'acampamento' }),
      ui.btn(`c:view:${uid}:${c._id}`, `Cuidar de ${creatures.nameOf(c)}`.slice(0, 80), { icon: 'coracao' }),
      ui.btn(`sh:bag:${uid}:comida`, 'Mochila', { icon: 'mochila' }),
      menuBtn(uid)
    )
  ), { files: [ui.file(img, 'expedicao.png'), ...r.files] }));
}

async function fight(i, spawnId) {
  const sp = await Spawn.findById(spawnId).catch(() => null);
  if (!sp || sp.status !== 'active' || sp.lockedBy !== i.user.id || new Date(sp.expiresAt) < new Date()) throw new UserError('O primal selvagem já foi embora...', { icon: 'fugir' });
  await battles.ensureFree(i);
  const doc = await battles.startWild(i, { creature: sp.creature, zone: sp.zone, spawnId: String(sp._id), source: 'expedition' });
  return battles.present(i, doc, { newMessage: true });
}


async function component(i, { action, args }, client) {
  switch (action) {
    case 'home': return home(i);
    case 'cre': return chooseZone(i, i.values[0]);
    case 'go': return go(i, args[0], i.values?.[0] || args[1], client);
    case 'fight': return fight(i, args[0]);
  }
}

module.exports = { ns: 'ex', component };
