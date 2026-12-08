'use strict';
// Central do treinador (aberta pelo /jogar): equipe, centro de cura, diário, ranking e atalhos para todos os sistemas.
const Trainer = require('../models/Trainer');
const Creature = require('../models/Creature');
const { SPECIES } = require('../data/species');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt, ts, duration } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const battles = require('../services/battles');
const { menuBtn, creatureOptions, line, trainerSummary } = require('./common');

async function home(i) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const active = await battles.activeBattleOf(i.guildId, uid);
  const party = await creatures.party(i.guildId, uid);
  const lead = party.find(c => !c.isEgg);
  const body = [
    ui.header('home', `Central do treinador — ${t.name}`, 'Tudo o que você pode fazer em Primalis'),
    ui.text(trainerSummary(t)),
    lead ? ui.text(`${e('pata')} Parceiro: ${line(lead)}`) : null,
    active ? ui.text(`${e('alerta')} Você tem uma **batalha em andamento**.`) : null,
    ui.sep(),
    ui.text(`### ${e('pata')} Primais`),
    ui.row(
      ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }),
      ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }),
      ui.btn(`c:pick:${uid}`, 'Cuidar', { icon: 'coracao' }),
      ui.btn(`d:home:${uid}`, 'Criadouro', { icon: 'ovo' }),
      ui.btn(`m:center:${uid}`, 'Centro de Cura', { icon: 'cura' })
    ),
    ui.text(`### ${e('mapa')} Aventura`),
    ui.row(
      ui.btn(`x:home:${uid}`, 'Explorar', { style: 'primary', icon: 'explorar' }),
      ui.btn(`ex:home:${uid}`, 'Expedição', { style: 'primary', icon: 'acampamento' }),
      ui.btn(`a:home:${uid}`, 'Arenas', { icon: 'arena' }),
      ui.btn(`a:leaguehome:${uid}`, 'Liga', { icon: 'liga' }),
      ui.btn(`cx:home:${uid}:0`, 'Códex', { icon: 'codex' })
    ),
    ui.text(`### ${e('mochila')} Itens e conta`),
    ui.row(
      ui.btn(`sh:bag:${uid}:capsula`, 'Mochila', { icon: 'mochila' }),
      ui.btn(`sh:shop:${uid}:capsula`, 'Loja', { icon: 'loja' }),
      ui.btn(`m:daily:${uid}`, 'Diário', { style: 'success', icon: 'diario' }),
      ui.btn(`pf:view:${uid}:${uid}`, 'Perfil', { icon: 'perfil' }),
      ui.btn(`m:rank:${uid}:captures`, 'Ranking', { icon: 'trofeu' })
    ),
    ui.text(`### ${e('grupo')} Social e missões`),
    ui.row(
      ui.btn(`pvp:new:${uid}`, 'Desafiar', { style: 'danger', icon: 'batalha' }),
      ui.btn(`tr:new:${uid}`, 'Trocar', { icon: 'troca' }),
      ui.btn(`pf:who:${uid}`, 'Ver treinador', { icon: 'busca' }),
      ui.btn(`pf:tab:${uid}:${uid}:missoes`, 'Missões', { style: 'success', icon: 'missao' }),
      ui.btn(`h:home:${uid}`, 'Como jogar', { icon: 'ajuda' })
    ),
    active ? ui.row(ui.btn(`m:resume:${uid}`, 'Retomar batalha', { style: 'primary', icon: 'batalha' }), ui.btn(`m:abandon:${uid}`, 'Abandonar batalha', { style: 'danger', icon: 'bandeira' })) : null
  ];
  return ui.send(i, ui.view(ui.container(body)));
}

async function team(i) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const party = (await creatures.party(i.guildId, i.user.id)).map(c => creatures.refreshCare(c));
  await Promise.all(party.map(c => c.save()));
  const img = await cards.teamCard(party.map(c => c.toObject()), { trainerName: t.name, arts: artMap(cfg) });
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('grupo', 'Sua equipe', `${party.length}/6 primais`),
    ui.gallery('equipe.png'),
    ui.text(party.map((c, idx) => `\`${idx + 1}\` ${line(c)}${c.pendingMoves?.length ? ` ${e('codex')}` : ''}`).join('\n') || 'Sua equipe está vazia.'),
    ui.sep(),
    party.length ? ui.select(`c:sel:${uid}`, 'Ver ficha de um primal', creatureOptions(party.filter(c => !c.isEgg))) : null,
    party.length > 1 ? ui.select(`m:lead:${uid}`, 'Definir o primal líder (primeiro a lutar)', creatureOptions(party.filter(c => !c.isEgg))) : null,
    ui.row(ui.btn(`m:center:${uid}`, 'Curar equipe', { style: 'success', icon: 'cura' }), ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }), menuBtn(uid))
  ), { files: [ui.file(img, 'equipe.png')] }));
}

async function setLead(i) {
  const id = i.values[0];
  const party = await creatures.party(i.guildId, i.user.id);
  const idx = party.findIndex(c => String(c._id) === id);
  if (idx < 0) throw new UserError('Primal não encontrado na equipe.');
  const [lead] = party.splice(idx, 1);
  party.unshift(lead);
  await Promise.all(party.map((c, n) => Creature.updateOne({ _id: c._id }, { slot: n })));
  return team(i);
}

async function center(i) {
  const t = await trainers.requireTrainer(i);
  const party = await creatures.party(i.guildId, i.user.id);
  let healed = 0;
  for (const c of party) {
    if (c.isEgg) continue;
    const st = creatures.statsOf(c);
    if (c.hp < st.hp || c.status || c.moves.some(m => m.pp < require('../data/moves').MOVES[m.id].pp)) healed++;
    creatures.heal(c);
    await c.save();
  }
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('cura', 'Centro de Cura', 'Atendimento gratuito para todos os treinadores'),
    ui.text(healed ? `${e('sim')} Seus primais foram tratados! **${healed}** recuperaram PV, PP e tiveram os estados curados.\n-# Fome, energia e doenças são tratadas com cuidados — use **Cuidar** e o **Remédio Herbal**.` : `${e('sim')} Todos os seus primais já estavam em perfeito estado!`),
    ui.text(party.filter(c => !c.isEgg).map(line).join('\n')),
    ui.sep(),
    ui.row(ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), ui.btn(`x:home:${uid}`, 'Explorar', { style: 'primary', icon: 'explorar' }), menuBtn(uid))
  )));
}

async function daily(i) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const now = Date.now();
  const last = t.daily.last ? new Date(t.daily.last).getTime() : 0;
  const DAY = 86_400_000;
  const uid = i.user.id;
  if (now - last < DAY) {
    return ui.send(i, ui.view(ui.container(
      ui.header('diario', 'Recompensa diária', `Sequência atual: ${t.daily.streak} dia(s)`),
      ui.text(`${e('relogio')} Você já coletou hoje. Volte ${ts(last + DAY)}.`),
      ui.row(menuBtn(uid))
    )));
  }
  t.daily.streak = now - last < DAY * 2 ? t.daily.streak + 1 : 1;
  t.daily.last = new Date(now);
  const streak = Math.min(t.daily.streak, 7);
  const money = Math.floor(cfg.economy.dailyBase * (1 + (streak - 1) * 0.15) * cfg.economy.moneyMult);
  trainers.addMoney(t, money);
  const items = [['capsula', 3], ['pao_mel', 2]];
  if (streak >= 3) items.push(['super_capsula', 2]);
  if (streak >= 5) items.push(['ensopado', 1]);
  if (streak >= 7) items.push(['ultra_capsula', 2], ['doce_estelar', 1]);
  for (const [id, q] of items) trainers.addItem(t, id, q);
  await t.save();
  const { ITEMS } = require('../data/items');
  return ui.send(i, ui.view(ui.container(
    ui.header('diario', 'Recompensa diária coletada!', `Sequência: ${t.daily.streak} dia(s) seguidos`),
    ui.text(`${e('moedas')} **+${fmt(money)} moedas**\n${items.map(([id, q]) => `${e('pacote')} ${q}× ${ITEMS[id].name}`).join('\n')}`),
    ui.text(`-# Mantenha a sequência por 7 dias para recompensas maiores. Próxima coleta ${ts(now + DAY)}.`),
    ui.row(menuBtn(uid))
  )));
}

const RANKS = {
  captures: { label: 'Capturas', icon: 'capsula', sort: { 'stats.captures': -1 }, value: t => `${fmt(t.stats.captures)} capturas` },
  codex: { label: 'Códex', icon: 'codex', value: t => `${t.codex.caught.length} espécies` },
  money: { label: 'Riqueza', icon: 'moedas', sort: { money: -1 }, value: t => `${fmt(t.money)} moedas` },
  badges: { label: 'Insígnias', icon: 'insignia', value: t => `${t.badges.length}/8 insígnias${t.leagueWins ? ` • ${t.leagueWins}× campeão` : ''}` },
  pvp: { label: 'PvP', icon: 'batalha', sort: { 'stats.pvpWins': -1 }, value: t => `${t.stats.pvpWins}V / ${t.stats.pvpLosses}D` },
  battles: { label: 'Vitórias', icon: 'espada', sort: { 'stats.battlesWon': -1 }, value: t => `${fmt(t.stats.battlesWon)} vitórias` }
};

async function ranking(i, type = 'captures') {
  const r = RANKS[type] || RANKS.captures;
  let list;
  if (r.sort) list = await Trainer.find({ guildId: i.guildId }).sort(r.sort).limit(10);
  else {
    const all = await Trainer.find({ guildId: i.guildId }).select('userId name codex badges leagueWins').lean();
    const key = type === 'codex' ? t => t.codex.caught.length : t => t.badges.length * 10 + (t.leagueWins || 0);
    list = all.sort((a, b) => key(b) - key(a)).slice(0, 10).map(t => ({ ...t, stats: {} }));
  }
  const medals = ['coroa', 'trofeu', 'insignia'];
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('trofeu', `Ranking — ${r.label}`, i.guild?.name),
    ui.text(list.map((t, n) => `${n < 3 ? e(medals[n]) : `\`${n + 1}.\``} <@${t.userId}> — ${r.value(t)}`).join('\n') || 'Ninguém no ranking ainda.'),
    ui.sep(),
    ui.select(`m:rank:${uid}`, 'Trocar categoria', Object.entries(RANKS).map(([k, v]) => ({ label: v.label, value: k, icon: v.icon, default: k === type }))),
    ui.row(menuBtn(uid))
  )));
}

async function component(i, { action, args }, client) {
  switch (action) {
    case 'home': return home(i);
    case 'team': return team(i);
    case 'lead': return setLead(i);
    case 'center': return center(i);
    case 'daily': return daily(i);
    case 'rank': return ranking(i, i.values?.[0] || args[0]);
    case 'resume': return battles.resume(i);
    case 'abandon': await battles.abandon(i, client); return home(i);
  }
}

module.exports = { ns: 'm', component, home, team };
