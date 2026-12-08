'use strict';
// Desafio PvP entre treinadores (Central → Desafiar), com níveis normalizados (configurável no painel).
const Battle = require('../models/Battle');
const B = require('../engine/battle');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { UserError } = require('../util/errors');
const { getConfig } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const battles = require('../services/battles');
const { log } = require('../services/logger');
const menu = require('./menu');
const { userPicker, pickedUser } = require('./common');

async function teamFor(guildId, userId, cfg) {
  const party = (await creatures.party(guildId, userId)).filter(c => !c.isEgg).slice(0, cfg.battle.pvpTeamSize);
  if (!party.length) return [];
  const lvl = cfg.battle.pvpNormalize ? cfg.battle.pvpLevel : null;
  return party.map(c => B.makeBattler(c.toObject(), lvl ? { levelOverride: lvl } : { fullHeal: true }));
}

async function checkPlayers(i, aId, bId, cfg) {
  if (!cfg.modules.pvp) throw new UserError('O PvP está desativado neste servidor.', { icon: 'cadeado' });
  if (aId === bId) throw new UserError('Você não pode batalhar contra si mesmo.');
  const [ta, tb] = await Promise.all([trainers.get(i.guildId, aId), trainers.get(i.guildId, bId)]);
  if (!ta) throw new UserError('Use **/jogar** para começar sua jornada antes de desafiar alguém.', { icon: 'broto' });
  if (!tb) throw new UserError('Esse usuário ainda não começou a jornada em Primalis.', { icon: 'broto' });
  for (const [id, t] of [[aId, ta], [bId, tb]]) {
    if (await battles.activeBattleOf(i.guildId, id)) throw new UserError(`**${t.name}** já está em uma batalha.`, { icon: 'batalha' });
  }
  return [ta, tb];
}

function teamLine(team) {
  return team.map(b => `${typeE(b.types[0])} ${B.displayName(b)}`).join(' • ') || 'sem primais';
}

async function pickOpponent(i) {
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.pvp) throw new UserError('O PvP está desativado neste servidor.', { icon: 'cadeado' });
  await trainers.requireTrainer(i);
  const rules = cfg.battle.pvpNormalize ? `todos os primais lutam no **nível ${cfg.battle.pvpLevel}**` : 'os primais lutam no nível atual';
  return userPicker(i, {
    icon: 'batalha', title: 'Desafiar um treinador', sub: 'Batalha PvP com ações secretas',
    info: `Escolha quem você quer desafiar. O desafio aparece no canal e a pessoa escolhe se aceita.\n-# Até ${cfg.battle.pvpTeamSize} primais por time, ${rules}, PV cheio e sem itens.`,
    customId: `pvp:newu:${i.user.id}`, placeholder: 'Escolha o oponente'
  });
}

async function challenge(i, client) {
  const target = await pickedUser(i, client);
  if (!target) throw new UserError('Não encontrei esse usuário.');
  if (target.bot) throw new UserError('Bots não batalham... ainda.');
  const cfg = await getConfig(i.guildId);
  const [ta, tb] = await checkPlayers(i, i.user.id, target.id, cfg);
  const [teamA, teamB] = await Promise.all([teamFor(i.guildId, i.user.id, cfg), teamFor(i.guildId, target.id, cfg)]);
  if (!teamA.length || !teamB.length) throw new UserError('Os dois treinadores precisam ter primais na equipe.', { icon: 'grupo' });
  const rules = cfg.battle.pvpNormalize ? `Todos os primais lutam no **nível ${cfg.battle.pvpLevel}** com PV cheio` : 'Primais lutam no nível atual, com PV cheio';
  const payload = ui.view(ui.container(
    ui.header('batalha', 'Desafio de batalha!', `${ta.name} vs ${tb.name}`),
    ui.text(`<@${target.id}>, **${ta.name}** te desafiou para uma batalha de primais!`),
    ui.text([
      `${e('grupo')} **${ta.name}**: ${teamLine(teamA)}`,
      `${e('grupo')} **${tb.name}**: ${teamLine(teamB)}`,
      `${e('info')} ${rules} • até ${cfg.battle.pvpTeamSize} por time • sem itens.`,
      `-# Cada jogador escolhe a ação em segredo pelo botão **Escolher ação**; o turno resolve quando os dois escolherem.`
    ].join('\n')),
    ui.sep(),
    ui.row(
      ui.btn(`pvp:acc:${target.id}:${i.user.id}`, 'Aceitar', { style: 'success', icon: 'ok' }),
      ui.btn(`pvp:dec:${target.id}:${i.user.id}`, 'Recusar', { style: 'danger', icon: 'nao' }),
      ui.btn(`pvp:cancel:${i.user.id}:${target.id}`, 'Cancelar desafio', { icon: 'voltar' })
    )
  ));
  payload.allowedMentions = { users: [target.id] };
  await ui.sendNew(i, payload);
  return menu.home(i);
}

async function accept(i, challengerId, client) {
  const cfg = await getConfig(i.guildId);
  const [ta, tb] = await checkPlayers(i, challengerId, i.user.id, cfg);
  const [teamA, teamB] = await Promise.all([teamFor(i.guildId, challengerId, cfg), teamFor(i.guildId, i.user.id, cfg)]);
  if (!teamA.length || !teamB.length) throw new UserError('Os dois treinadores precisam ter primais na equipe.', { icon: 'grupo' });
  const state = B.createBattle({
    id: battles.newId(), kind: 'pvp',
    sides: [{ id: challengerId, name: ta.name, team: teamA, avatar: ta.look }, { id: i.user.id, name: tb.name, team: teamB, avatar: tb.look }]
  });
  state.log = [`{batalha} **${ta.name}** e **${tb.name}** vão batalhar!`, `${ta.name}: Vai, **${B.displayName(B.active(state, 0))}**!`, `${tb.name}: Vai, **${B.displayName(B.active(state, 1))}**!`];
  for (const [t, foe] of [[ta, teamB], [tb, teamA]]) { for (const b of foe) trainers.seen(t, b.speciesId); await t.save(); }
  const zones = ['ruinas', 'vulcao', 'pico', 'ceu', 'santuario', 'costa'];
  const doc = await Battle.create({ _id: state.id, guildId: i.guildId, kind: 'pvp', users: [challengerId, i.user.id], channelId: i.channelId, messageId: i.message.id, context: { zone: zones[Math.floor(Math.random() * zones.length)] }, state });
  log(client, i.guildId, 'batalha', 'Batalha PvP iniciada', [`<@${challengerId}> vs <@${i.user.id}>`]);
  return ui.send(i, await battles.renderPayload(doc));
}

async function closed(i, title, text) {
  return ui.send(i, ui.view(ui.container(ui.header('bandeira', title), ui.text(text))));
}


async function component(i, { action, args }, client) {
  const [other] = args;
  switch (action) {
    case 'new': return pickOpponent(i);
    case 'newu': return challenge(i, client);
    case 'acc': return accept(i, other, client);
    case 'dec': return closed(i, 'Desafio recusado', `<@${i.user.id}> recusou o desafio de <@${other}>.`);
    case 'cancel': return closed(i, 'Desafio cancelado', `<@${i.user.id}> cancelou o desafio.`);
  }
}

module.exports = { ns: 'pvp', component, teamFor };
