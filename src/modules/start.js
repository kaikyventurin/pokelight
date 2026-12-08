'use strict';
// Começo da jornada (aberto pelo /jogar quando o jogador ainda não tem conta): escolha do primal inicial e criação do treinador.
const Trainer = require('../models/Trainer');
const { SPECIES, STARTERS } = require('../data/species');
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

async function startersImage(arts) {
  const { canvas, ctx, W, H } = C.make(1000, 440);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'ESCOLHA SEU PRIMEIRO PRIMAL');
  for (let i = 0; i < STARTERS.length; i++) {
    const sp = SPECIES[STARTERS[i]];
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
    ui.header('broto', 'Bem-vindo a Primalis!', 'Um mundo de criaturas elementais esperando por você'),
    ui.text('Antes de partir, escolha o primal que vai te acompanhar desde o primeiro passo. Ele será seu parceiro em batalhas, expedições e na conquista das oito arenas.'),
    ui.gallery('iniciais.png'),
    ui.text(desc),
    ui.sep(),
    ui.row(...STARTERS.map(id => ui.btn(`st:pick:${i.user.id}:${id}`, SPECIES[id].name, { style: 'primary', icon: `t_${SPECIES[id].types[0]}` })))
  ), { files: [ui.file(img, 'iniciais.png')] }));
}

async function component(i, { action, args }, client) {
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
    ui.header('vitoria', `${SPECIES[id].name} agora é seu parceiro!`, 'Sua jornada começou'),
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

module.exports = { ns: 'st', component, welcome };
