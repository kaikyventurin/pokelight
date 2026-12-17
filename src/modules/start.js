'use strict';
// Começo da jornada (aberto pelo /jogar quando o jogador ainda não tem conta): escolha do primal inicial e criação do treinador.
const Trainer = require('../models/Trainer');
const { SPECIES, STARTERS, startersOf } = require('../data/species');
const { REGIONS } = require('../data/world');
const { TYPES } = require('../data/types');
const C = require('../render/canvas');
const cards = require('../render/cards');
const { THEME } = require('../render/theme');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const { generateCreature } = require('../engine/generate');
const { log } = require('../services/logger');

async function startersImage(arts, list = STARTERS, heading = 'ESCOLHA SEU PRIMEIRO PRIMAL') {
  const { canvas, ctx, W, H } = C.make(1000, 440);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, heading);
  for (let i = 0; i < list.length; i++) {
    const sp = SPECIES[list[i]];
    const x = 50 + i * 310;
    C.panel(ctx, x, 92, 290, 316, { glow: true });
    await C.sprite(ctx, sp.id, x + 55, 108, 180, { art: arts[sp.id] });
    C.text(ctx, sp.name.toUpperCase(), x + 145, 320, { size: 24, family: THEME.fontTitle, align: 'center' });
    ctx.font = C.font(14, 800);
    const tw = ctx.measureText(TYPES[sp.types[0]].name).width + 40;
    await C.typePills(ctx, x + 145 - tw / 2, 334, sp.types);
    C.text(ctx, `Opção ${i + 1}`, x + 145, 390, { size: 14, weight: 800, align: 'center', color: THEME.muted });
  }
  return C.encode(canvas);
}

// Tela de boas-vindas com os três primais iniciais
async function welcome(i) {
  const cfg = await getConfig(i.guildId);
  const img = await startersImage(artMap(cfg));
  const desc = STARTERS.map(id => { const s = SPECIES[id]; return `${typeE(s.types[0])} **${s.name}** — ${s.desc}`; }).join('\n');
  return ui.send(i, ui.view(ui.container(
    ui.hero('broto', 'Bem-vindo a Primalis!', 'Um mundo de criaturas elementais esperando por você'),
    ui.text('Antes de partir, escolha o primal que vai te acompanhar desde o primeiro passo. Ele será seu parceiro em batalhas, expedições e na conquista das oito arenas.'),
    ui.gallery('iniciais.png'),
    ui.text(desc),
    ui.sep(),
    ui.row(...STARTERS.map(id => ui.btn(`st:pick:${i.user.id}:${id}`, SPECIES[id].name, { style: 'primary', icon: `t_${SPECIES[id].types[0]}` })))
  ), { files: [ui.file(img, 'iniciais.png')] }));
}

// Escolha do inicial de uma região nova (depois de viajar para ela pela primeira vez)
async function regionWelcome(i, t) {
  const r = REGIONS[t.region];
  const list = startersOf(t.region);
  const cfg = await getConfig(i.guildId);
  const img = await startersImage(artMap(cfg), list, `${r.short.toUpperCase()}: ESCOLHA SEU PARCEIRO`);
  const desc = list.map(id => { const s = SPECIES[id]; return `${typeE(s.types[0])} **${s.name}** — ${s.desc}`; }).join('\n');
  return ui.send(i, ui.view(ui.container(
    ui.hero('mapa', `Bem-vindo a ${r.name}!`, 'Uma jornada nova, do zero'),
    ui.text(`Aqui você recomeça: sem insígnias, sem moedas e com um parceiro novo. Seu progresso na outra região está guardado e você pode voltar quando quiser em **Mais sistemas → Viajar**.`),
    ui.gallery('iniciais.png'),
    ui.text(desc),
    ui.sep(),
    ui.row(...list.map(id => ui.btn(`st:rpick:${i.user.id}:${id}`, SPECIES[id].name, { style: 'primary', icon: `t_${SPECIES[id].types[0]}` })))
  ), { files: [ui.file(img, 'iniciais.png')] }));
}

async function regionPick(i, id, client) {
  const t = await trainers.requireTrainer(i);
  if (t.starterId) throw new UserError('Você já escolheu seu parceiro nesta região!');
  if (!startersOf(t.region).includes(id)) throw new UserError('Primal inicial inválido.');
  const cfg = await getConfig(i.guildId);
  t.starterId = id;
  trainers.addMoney(t, cfg.economy.startMoney);
  for (const [it, q] of Object.entries(START_ITEMS)) trainers.addItem(t, it, q);
  const data = generateCreature(id, 5, { shinyRate: cfg.spawn.shinyRate });
  data.genes = Object.fromEntries(Object.entries(data.genes).map(([k, v]) => [k, Math.max(v, 15)]));
  const c = await creatures.give(i.guildId, i.user.id, data, { caughtWith: 'capsula', zone: REGIONS[t.region].zones[0].id });
  trainers.caught(t, id);
  if (c.shiny) t.stats.shinies++;
  await t.save();
  log(client, i.guildId, 'conta', 'Nova região', [`${e('mapa')} <@${i.user.id}> começou a jornada em **${REGIONS[t.region].name}** com **${SPECIES[id].name}**${c.shiny ? ' (brilhante!)' : ''}.`]);
  const img = await cards.creatureCard(c.toObject(), { owner: t.name, art: artMap(cfg)[id] });
  return ui.send(i, ui.view(ui.container(
    ui.hero('vitoria', `${SPECIES[id].name} agora é seu parceiro!`, `Sua jornada em ${REGIONS[t.region].name} começou`),
    ui.gallery('ficha.png'),
    ui.text([
      `${e('mochila')} Você recebeu **10 Cápsulas**, **5 Poções**, **5 Bagas Doces**, **2 Pães de Mel** e **1 Antídoto**.`,
      `${e('moedas')} Saldo inicial: **${cfg.economy.startMoney.toLocaleString('pt-BR')} moedas**.`,
      `${e('mapa')} Primeira cidade: **${REGIONS[t.region].cities[0].name}**. Vença os 8 ginásios do arquipélago e a Liga de ${REGIONS[t.region].short}!`
    ].join('\n')),
    ui.sep(),
    ui.row(ui.btn(`m:home:${i.user.id}`, 'Abrir menu', { style: 'primary', icon: 'home' }), ui.btn(`c:view:${i.user.id}:${c._id}`, 'Ver ficha', { icon: 'perfil' }))
  ), { files: [ui.file(img, 'ficha.png')] }));
}

const START_ITEMS = { capsula: 10, pocao: 5, baga_doce: 5, pao_mel: 2, antidoto: 1 };

async function component(i, { action, args }, client) {
  if (action === 'rpick') return regionPick(i, args[0], client);
  if (action !== 'pick') return;
  const id = args[0];
  if (!STARTERS.includes(id)) throw new UserError('Primal inicial inválido.');
  if (await trainers.get(i.guildId, i.user.id)) throw new UserError('Você já escolheu seu primal inicial!');
  const cfg = await getConfig(i.guildId);
  const t = await Trainer.create({
    guildId: i.guildId, userId: i.user.id, name: i.member?.displayName || i.user.globalName || i.user.username,
    money: cfg.economy.startMoney, starterId: id,
    items: { capsula: 10, pocao: 5, baga_doce: 5, pao_mel: 2, antidoto: 1 }
  });
  const data = generateCreature(id, 5, { shinyRate: cfg.spawn.shinyRate });
  data.genes = Object.fromEntries(Object.entries(data.genes).map(([k, v]) => [k, Math.max(v, 15)]));
  const c = await creatures.give(i.guildId, i.user.id, data, { caughtWith: 'capsula', zone: 'campos' });
  trainers.caught(t, id);
  if (c.shiny) t.stats.shinies++;
  await t.save();
  log(client, i.guildId, 'conta', 'Nova jornada', [`${e('add_user')} <@${i.user.id}> começou a jornada com **${SPECIES[id].name}**${c.shiny ? ' (brilhante!)' : ''}.`]);
  const img = await cards.creatureCard(c.toObject(), { owner: t.name, art: artMap(cfg)[id] });
  return ui.send(i, ui.view(ui.container(
    ui.hero('vitoria', `${SPECIES[id].name} agora é seu parceiro!`, 'Sua jornada começou'),
    ui.gallery('ficha.png'),
    ui.text([
      `${e('mochila')} Você recebeu **10 Cápsulas**, **5 Poções**, **5 Bagas Doces**, **2 Pães de Mel** e **1 Antídoto**.`,
      `${e('moedas')} Saldo inicial: **${cfg.economy.startMoney.toLocaleString('pt-BR')} moedas**.`,
      '',
      `**Próximos passos** (tudo pela central, que abre com **/jogar**)`,
      `${e('explorar')} **Explorar** — encontre primais selvagens e treinadores`,
      `${e('acampamento')} **Expedição** — envie seu primal para buscar recursos`,
      `${e('coracao')} **Cuidar** — alimente, dê carinho e treine seus primais`,
      `${e('arena')} **Arenas** — desafie os líderes e conquiste insígnias`
    ].join('\n')),
    ui.sep(),
    ui.row(ui.btn(`m:home:${i.user.id}`, 'Abrir menu', { style: 'primary', icon: 'home' }), ui.btn(`c:view:${i.user.id}:${c._id}`, 'Ver ficha', { icon: 'perfil' }))
  ), { files: [ui.file(img, 'ficha.png')] }));
}

module.exports = { ns: 'st', component, welcome, regionWelcome };
