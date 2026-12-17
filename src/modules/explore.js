'use strict';
// Exploração (pela central do /jogar) — viaje pelas zonas: encontre primais selvagens, treinadores, itens e moedas.
const { ZONE, levelCap, cityOf, regionOf } = require('../data/world');
const { ITEMS } = require('../data/items');
const { SPECIES } = require('../data/species');
const { wildFor, randomTrainer, weighted, randInt } = require('../engine/generate');
const creatures = require('../services/creatures');
const scenes = require('../render/scenes');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, zoneE, itemE, ZONE_ICON } = require('../util/emojis');
const { fmt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig } = require('../services/guilds');
const trainers = require('../services/trainers');
const battles = require('../services/battles');
const { menuBtn } = require('./common');

function zoneOptions(t, current) {
  return regionOf(t).zones.map(z => {
    const open = t.badges.length >= z.badges;
    return { label: `${z.name} • Nv. ${z.levels[0]}–${z.levels[1]}`, value: z.id, description: open ? z.desc : `Bloqueada: requer ${z.badges} insígnia(s)`, icon: open ? ZONE_ICON[z.id] || 'mapa' : 'cadeado', default: z.id === current };
  });
}

async function home(i, notice) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.explore) throw new UserError('A exploração está desativada neste servidor.', { icon: 'cadeado' });
  const uid = i.user.id;
  const img = await scenes.zonesCard(t.badges.length, { title: `EXPLORAR ${regionOf(t).short.toUpperCase()}`, zones: regionOf(t).zones });
  const cd = t.cooldowns?.explore ? new Date(t.cooldowns.explore).getTime() - Date.now() : 0;
  return ui.send(i, ui.view(ui.container(
    ui.hero('explorar', `Explorar ${regionOf(t).name}`, `${cityOf(t).name} • primais até o Nv. ${levelCap(t)} • ${t.badges.length}/8 insígnias`),
    notice ? ui.text(notice) : null,
    ui.gallery('mapa.png'),
    ui.text([
      `Em cada exploração você pode encontrar **primais selvagens** para capturar, **treinadores** para batalhar, **itens** ou **moedas**.`,
      `-# ${e('cadeado')} Em **${cityOf(t).name}** os selvagens vêm até o **Nv. ${levelCap(t)}**, no máximo 5 níveis acima do seu primal mais forte. Vença o ginásio da cidade para avançar e encontrar primais mais fortes.`,
      cd > 0 ? `${e('relogio')} Você pode explorar de novo ${ts(Date.now() + cd)}.` : `${e('sim')} Pronto para explorar!`
    ].join('\n')),
    ui.select(`x:go:${uid}`, 'Escolha a zona para explorar', zoneOptions(t)),
    ui.row(ui.btn(`m:center:${uid}`, 'Centro de Cura', { icon: 'cura' }), ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), menuBtn(uid))
  ), { files: [ui.file(img, 'mapa.png')] }));
}

function againRow(uid, zoneId) {
  return ui.row(ui.btn(`x:go:${uid}:${zoneId}`, 'Explorar de novo', { style: 'primary', icon: 'explorar' }), ui.btn(`x:home:${uid}`, 'Trocar de zona', { icon: 'mapa' }), ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), menuBtn(uid));
}

async function go(i, zoneId) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.explore) throw new UserError('A exploração está desativada neste servidor.', { icon: 'cadeado' });
  const zone = ZONE[zoneId];
  if (!zone) throw new UserError('Zona inválida.');
  if (zone.region !== (t.region || 'r1')) throw new UserError(`**${zone.name}** fica em outra região. Use **Viajar entre regiões** para ir até lá.`, { title: 'Outra região', icon: 'mapa' });
  if (t.badges.length < zone.badges) throw new UserError(`**${zone.name}** só abre com **${zone.badges} insígnia(s)**. Desafie as arenas!`, { title: 'Zona bloqueada', icon: 'cadeado' });
  const cd = t.cooldowns?.explore ? new Date(t.cooldowns.explore).getTime() - Date.now() : 0;
  if (cd > 0) throw new UserError(`Seus primais estão recuperando o fôlego. Explore de novo ${ts(Date.now() + cd)}.`, { title: 'Calma, treinador!', icon: 'relogio' });
  await battles.ensureFree(i);
  // garante que há alguém em condições de lutar antes de gastar a exploração
  await battles.playerTeam(i);
  t.cooldowns.explore = new Date(Date.now() + cfg.economy.exploreCooldown * 1000);
  t.stats.explorations = (t.stats.explorations || 0) + 1;
  await t.save();
  const uid = i.user.id;
  const roll = Math.random() * 100;

  if (roll < 64) {
    const { creature } = wildFor(zone.id, { cap: await creatures.encounterCap(i.guildId, t), shinyRate: cfg.spawn.shinyRate, legendaries: cfg.spawn.legendaries, legendaryMult: cfg.spawn.legendaryMult });
    const doc = await battles.startWild(i, { creature, zone: zone.id, source: 'explore' });
    return battles.present(i, doc);
  }
  if (roll < 82) {
    const npc = randomTrainer(zone, Math.random, await creatures.encounterCap(i.guildId, t));
    const doc = await battles.startNpc(i, { npc, zone: zone.id, context: { source: 'explore' } });
    return battles.present(i, doc);
  }
  if (roll < 94) {
    const loot = zone.loot.filter(([id]) => ITEMS[id] && id !== 'capsula_mestra');
    const id = weighted(loot);
    const qty = ITEMS[id].kind === 'comida' || ITEMS[id].kind === 'capsula' ? randInt(1, 3) : 1;
    trainers.addItem(t, id, qty);
    await t.save();
    const img = await cards.messageCard('ITEM ENCONTRADO!', [`${qty}× ${ITEMS[id].name}`, ITEMS[id].desc, zone.name], { icon: 'package' });
    return ui.send(i, ui.view(ui.container(
      ui.hero('pacote', 'Você encontrou algo!', zone.name),
      ui.gallery('achado.png'),
      ui.text(`${itemE(id)} Você encontrou **${qty}× ${ITEMS[id].name}** escondido(s) pelo caminho!`),
      againRow(uid, zone.id)
    ), { files: [ui.file(img, 'achado.png')] }));
  }
  const coins = Math.floor(randInt(zone.levels[0], zone.levels[1]) * 18 * cfg.economy.moneyMult);
  trainers.addMoney(t, coins);
  await t.save();
  const seen = SPECIES[zone.species[Math.floor(Math.random() * zone.species.length)]];
  const img = await cards.messageCard('UMA CAMINHADA TRANQUILA', [`+${fmt(coins)} moedas`, `Você avistou um ${seen.name} ao longe...`, zone.name], { icon: 'coins' });
  return ui.send(i, ui.view(ui.container(
    ui.hero('moedas', 'Caminhada tranquila', zone.name),
    ui.gallery('achado.png'),
    ui.text(`${e('moedas')} Você achou **${fmt(coins)} moedas** perdidas no chão. ${zoneE(zone.id)} Ao longe, um **${seen.name}** fugiu antes que você chegasse perto.`),
    againRow(uid, zone.id)
  ), { files: [ui.file(img, 'achado.png')] }));
}

async function component(i, { action, args }) {
  switch (action) {
    case 'home': return home(i);
    case 'go': return go(i, i.values?.[0] || args[0]);
  }
}

module.exports = { ns: 'x', component, zoneOptions };
