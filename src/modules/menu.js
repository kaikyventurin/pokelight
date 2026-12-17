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
const journey = require('../services/journey');
const { cityOf, levelCap, regionOf, REGION_LIST } = require('../data/world');
const regions = require('../services/regions');
const pfImg = require('../render/profile');

async function home(i) {
  const t = await trainers.requireTrainer(i);
  // região nova ainda sem parceiro: abre a escolha do inicial dela
  if (!t.starterId && regions.current(t) !== 'r1') return require('./start').regionWelcome(i, t);
  const uid = i.user.id;
  const active = await battles.activeBattleOf(i.guildId, uid);
  const party = await creatures.party(i.guildId, uid);
  const lead = party.find(c => !c.isEgg);
  const lv = journey.level(t);
  const avatar = await pfImg.avatarThumb(t.toObject(), lv);

  // avisos com ação ao lado (no máximo 2, por prioridade)
  const alerts = [];
  if (active) alerts.push(ui.item([`${e('alerta')} **Batalha em andamento**`, '-# Volte para ela ou abandone pelo menu **Mais sistemas**.'], ui.btn(`m:resume:${uid}`, 'Retomar', { style: 'primary', icon: 'batalha' })));
  const egg = party.find(c => c.isEgg && new Date(c.hatchAt) <= new Date());
  if (egg) alerts.push(ui.item([`${e('ovo')} **Um ovo está pronto para chocar!**`, '-# Ele nasce no Criadouro.'], ui.btn(`d:home:${uid}:a`, 'Chocar', { style: 'success', icon: 'ovo' })));
  const ms = journey.missions(t);
  const ach = journey.achievementTotals(t);
  if (ms.claimable || ach.claimable) alerts.push(ui.item([`${e('diario')} **Recompensas para coletar**`, `-# ${[ms.claimable ? `${ms.claimable} missão(ões)` : null, ach.claimable ? `${ach.claimable} conquista(s)` : null].filter(Boolean).join(' e ')}`], ui.btn(`pf:tab:${uid}:${uid}:${ms.claimable ? 'missoes' : 'conquistas'}:a`, 'Coletar', { style: 'success', icon: 'diario' })));
  const dailyReady = !t.daily.last || Date.now() - new Date(t.daily.last).getTime() >= 86_400_000;
  if (dailyReady) alerts.push(ui.item([`${e('diario')} **Recompensa diária disponível**`, `-# Sequência atual: ${t.daily.streak || 0} dia(s)`], ui.btn(`m:daily:${uid}:a`, 'Coletar', { style: 'success', icon: 'diario' })));

  const more = [
    { label: 'Viajar entre regiões', value: 'rg:home:{u}', icon: 'mapa', description: REGION_LIST.some(r => r.id !== regions.current(t) && regions.unlocked(t, r.id)) ? 'Uma nova região está liberada!' : 'Vença a Liga para liberar a próxima região' },
    { label: 'Mercador Viajante', value: 'mc:home:{u}', icon: 'loja', description: 'Ofertas do dia com desconto e itens raros' },
    { label: 'Conquistas', value: 'pf:tab:{u}:{u}:conquistas', icon: 'premio', description: `${ach.done}/${ach.total} níveis conquistados` },
    { label: 'Códex', value: 'cx:home:{u}:0', icon: 'codex', description: `${t.codex.caught.length} espécies registradas` },
    { label: 'Ranking', value: 'm:rank:{u}:captures', icon: 'trofeu', description: 'Os melhores treinadores do servidor' },
    { label: 'Desafiar um treinador', value: 'pvp:new:{u}', icon: 'batalha', description: 'Batalha PvP com ações secretas' },
    { label: 'Trocar com alguém', value: 'tr:new:{u}', icon: 'troca', description: 'Primais e moedas, com confirmação dupla' },
    { label: 'Ver treinador', value: 'pf:who:{u}', icon: 'busca', description: 'O perfil de outra pessoa' },
    { label: 'Como jogar', value: 'h:home:{u}', icon: 'ajuda', description: 'Guia por assunto' },
    active ? { label: 'Abandonar batalha', value: 'm:abandon:{u}', icon: 'bandeira', description: 'Encerra a batalha em andamento' } : null
  ].filter(Boolean).map(o => ({ ...o, value: o.value.replaceAll('{u}', uid) }));

  const body = [
    ui.hero('home', 'Central do treinador', `${t.name} • Nível ${lv.level} de treinador • ${cityOf(t).name}, ${regionOf(t).short}`, {
      thumb: 'attachment://avatar.png',
      lines: [
        ui.fields([
          ['moedas', 'Moedas', fmt(t.money)],
          ['insignia', 'Insígnias', `${t.badges.length}/8${t.leagueWins ? `  •  ${e('coroa')} Campeão ${t.leagueWins}×` : ''}`],
          ['codex', 'Códex', `${t.codex.caught.length}/${Object.keys(SPECIES).length} espécies`],
          ['mapa', 'Cidade', `${cityOf(t).name} • primais até o Nv. ${levelCap(t)}`]
        ]),
        lead ? `${e('pata')} Parceiro: ${line(lead)}` : null
      ]
    }),
    alerts.length ? ui.sep() : null,
    ...alerts.slice(0, 2),
    ui.sep(),
    ui.title('mapa', 'Aventura'),
    ui.row(
      ui.btn(`x:home:${uid}`, 'Explorar', { style: 'primary', icon: 'explorar' }),
      ui.btn(`ex:home:${uid}`, 'Expedição', { style: 'primary', icon: 'acampamento' }),
      ui.btn(`a:home:${uid}`, 'Ginásios', { icon: 'arena' }),
      ui.btn(`a:leaguehome:${uid}`, 'Liga', { icon: 'liga' }),
      ui.btn(`tw:home:${uid}`, 'Torre', { icon: 'castelo' })
    ),
    ui.title('pata', 'Primais'),
    ui.row(
      ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }),
      ui.btn(`c:pick:${uid}`, 'Cuidar', { icon: 'coracao' }),
      ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }),
      ui.btn(`d:home:${uid}`, 'Criadouro', { icon: 'ovo' }),
      ui.btn(`m:center:${uid}`, 'Centro de Cura', { icon: 'cura' })
    ),
    ui.title('perfil', 'Treinador'),
    ui.row(
      ui.btn(`pf:view:${uid}:${uid}`, 'Perfil', { icon: 'perfil' }),
      ui.btn(`pf:tab:${uid}:${uid}:missoes`, 'Missões', { style: 'success', icon: 'missao' }),
      ui.btn(`m:daily:${uid}`, 'Diário', { icon: 'diario' }),
      ui.btn(`sh:bag:${uid}:capsula`, 'Mochila', { icon: 'mochila' }),
      ui.btn(`sh:shop:${uid}:capsula`, 'Loja', { icon: 'loja' })
    ),
    ui.gap(),
    ui.select(`m:go:${uid}`, 'Mais sistemas...', more)
  ];
  return ui.send(i, ui.view(ui.container(body), { files: [ui.file(avatar, 'avatar.png')] }));
}

// Atalho do menu "Mais sistemas": repassa para o módulo do botão escolhido
async function go(i, client) {
  const target = String(i.values?.[0] || '');
  const [ns, action, uid, ...args] = target.split(':');
  const mod = require('../router').byNs.get(ns);
  if (!mod || uid !== i.user.id) throw new UserError('Opção inválida.');
  i.values = [];
  return mod.component(i, { action, uid, args }, client);
}

async function team(i) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const party = (await creatures.party(i.guildId, i.user.id)).map(c => creatures.refreshCare(c));
  await Promise.all(party.map(c => c.save()));
  const img = await cards.teamCard(party.map(c => c.toObject()), { trainerName: t.name, arts: artMap(cfg) });
  const uid = i.user.id;
  const alive = party.filter(c => !c.isEgg);
  const fainted = alive.filter(c => c.hp <= 0).length;
  const rows = party.map((c, idx) => {
    if (c.isEgg) return ui.item([`\`${idx + 1}\` ${line(c)}`, '-# Leve o ovo com você: ele choca sozinho no tempo certo.'], ui.btn(`d:home:${uid}`, 'Criadouro', { icon: 'ovo' }));
    const st = creatures.statsOf(c);
    const care = c.care || {};
    const notes = [
      `PV ${ui.meter(c.hp / st.hp, 8)}`,
      `${e('comer')} ${Math.round(care.hunger ?? 0)}%`,
      `${e('dormir')} ${Math.round(care.energy ?? 0)}%`,
      `${e('coracao')} ${Math.round(care.happiness ?? 0)}%`,
      c.pendingMoves?.length ? `${e('codex')} golpe novo` : null
    ].filter(Boolean).join(' • ');
    return ui.item([`\`${idx + 1}\` ${line(c)}`, `-# ${notes}`], ui.btn(`c:view:${uid}:${c._id}`, idx === 0 ? 'Líder' : 'Ficha', { style: idx === 0 ? 'primary' : 'secondary', icon: idx === 0 ? 'coroa' : 'olho' }));
  });
  return ui.send(i, ui.view(ui.container(
    ui.hero('grupo', 'Sua equipe', `${party.length}/6 primais${fainted ? ` • ${fainted} desmaiado(s)` : ''}`),
    ui.gallery('equipe.png'),
    ui.sep(),
    ...(rows.length ? rows : [ui.text('Sua equipe está vazia. Capture primais explorando o mundo.')]),
    alive.length > 1 ? ui.select(`m:lead:${uid}`, 'Escolher o líder (primeiro a lutar)', creatureOptions(alive)) : null,
    ...ui.footer(ui.btn(`m:center:${uid}`, 'Curar equipe', { style: fainted ? 'success' : 'secondary', icon: 'cura' }), ui.btn(`c:pick:${uid}`, 'Cuidar', { icon: 'coracao' }), ui.btn(`bx:page:${uid}:0`, 'Caixa', { icon: 'caixa' }), menuBtn(uid))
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
  const alive = party.filter(c => !c.isEgg);
  return ui.send(i, ui.view(ui.container(
    ui.hero('cura', 'Centro de Cura', 'Atendimento gratuito para todos os treinadores', {
      lines: [healed ? `${e('sim')} **${healed}** primal(is) recuperaram PV, PP e tiveram os estados curados.` : `${e('sim')} Todos os seus primais já estavam em perfeito estado!`]
    }),
    ui.sep(),
    ui.title('grupo', 'Equipe tratada', `${alive.length} primal(is) prontos para a próxima aventura`),
    ui.text(alive.map(line).join('\n') || 'Nenhum primal na equipe.'),
    ui.gap(),
    ui.text(`-# ${e('info')} Fome, energia e doenças não são tratadas aqui: use **Cuidar** e o **Remédio Herbal**.`),
    ...ui.footer(ui.btn(`x:home:${uid}`, 'Explorar', { style: 'primary', icon: 'explorar' }), ui.btn(`c:pick:${uid}`, 'Cuidar', { icon: 'coracao' }), ui.btn(`m:team:${uid}`, 'Equipe', { icon: 'grupo' }), menuBtn(uid))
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
      ui.hero('diario', 'Recompensa diária', `Sequência atual: ${t.daily.streak} dia(s)`, {
        lines: [`${e('relogio')} Você já coletou hoje. A próxima fica pronta ${ts(last + DAY)}.`]
      }),
      ui.sep(),
      streakTrack(Math.min(t.daily.streak, 7), false),
      ...ui.footer(ui.btn(`pf:tab:${uid}:${uid}:missoes`, 'Missões', { style: 'primary', icon: 'missao' }), menuBtn(uid))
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
  const { itemE } = require('../util/emojis');
  return ui.send(i, ui.view(ui.container(
    ui.hero('diario', 'Recompensa diária coletada!', `Sequência: ${t.daily.streak} dia(s) seguidos`, {
      lines: [`-# Próxima coleta ${ts(now + DAY)}.`]
    }),
    ui.sep(),
    ui.title('premio', 'Você recebeu'),
    ui.text([`${e('moedas')} **+${fmt(money)} moedas**`, ...items.map(([id, q]) => `${itemE(id)} **${q}×** ${ITEMS[id].name}`)].join('\n')),
    ui.gap(),
    streakTrack(streak, true),
    ...ui.footer(ui.btn(`pf:tab:${uid}:${uid}:missoes`, 'Missões', { style: 'primary', icon: 'missao' }), ui.btn(`sh:bag:${uid}:capsula`, 'Mochila', { icon: 'mochila' }), menuBtn(uid))
  )));
}

// trilha de 7 dias da sequência diária
const STREAK_BONUS = { 3: 'Super Cápsulas', 5: 'Ensopado', 7: 'Ultra Cápsulas e Doce Estelar' };
function streakTrack(streak, collected) {
  const days = Array.from({ length: 7 }, (_, n) => (n < streak ? e('sim') : n === streak && !collected ? e('relogio') : e('menos'))).join(' ');
  const next = Object.keys(STREAK_BONUS).map(Number).find(d => d > streak);
  return ui.text([
    `### ${e('dia')} Sequência da semana`,
    `${days}  **${streak}/7**`,
    next ? `-# No dia ${next} da sequência: bônus de ${STREAK_BONUS[next]}. Perder um dia zera a sequência.` : '-# Sequência máxima! Mantenha para seguir ganhando o prêmio completo.'
  ].join('\n'));
}

const RANKS = {
  captures: { label: 'Capturas', icon: 'capsula', sort: { 'stats.captures': -1 }, value: t => `${fmt(t.stats.captures)} capturas` },
  codex: { label: 'Códex', icon: 'codex', value: t => `${t.codex.caught.length} espécies` },
  money: { label: 'Riqueza', icon: 'moedas', sort: { money: -1 }, value: t => `${fmt(t.money)} moedas` },
  badges: { label: 'Insígnias', icon: 'insignia', value: t => `${regions.totalBadges(t)} insígnias${regions.totalLeagueWins(t) ? ` • ${regions.totalLeagueWins(t)}× campeão` : ''}` },
  pvp: { label: 'PvP', icon: 'batalha', sort: { 'stats.pvpWins': -1 }, value: t => `${t.stats.pvpWins}V / ${t.stats.pvpLosses}D` },
  battles: { label: 'Vitórias', icon: 'espada', sort: { 'stats.battlesWon': -1 }, value: t => `${fmt(t.stats.battlesWon)} vitórias` }
};

async function ranking(i, type = 'captures') {
  const r = RANKS[type] || RANKS.captures;
  let list;
  if (r.sort) list = await Trainer.find({ guildId: i.guildId }).sort(r.sort).limit(10);
  else {
    const all = await Trainer.find({ guildId: i.guildId }).select('userId name codex badges leagueWins region regionSaves').lean();
    const key = type === 'codex' ? t => t.codex.caught.length : t => regions.totalBadges(t) * 10 + regions.totalLeagueWins(t);
    list = all.sort((a, b) => key(b) - key(a)).slice(0, 10).map(t => ({ ...t, stats: {} }));
  }
  const medals = ['coroa', 'trofeu', 'insignia'];
  const uid = i.user.id;
  const fmtRow = (t, n) => `${n < 3 ? e(medals[n]) : `\`${String(n + 1).padStart(2, ' ')}.\``} ${t.userId === uid ? '**Você**' : `<@${t.userId}>`} — ${r.value(t)}`;
  const mine = list.findIndex(t => t.userId === uid);
  return ui.send(i, ui.view(ui.container(
    ui.hero(r.icon, `Ranking — ${r.label}`, i.guild?.name || 'Este servidor'),
    ui.sep(),
    list.length ? ui.text(`### ${e('coroa')} Pódio\n${list.slice(0, 3).map(fmtRow).join('\n')}`) : ui.text('Ninguém no ranking ainda.'),
    list.length > 3 ? ui.text(list.slice(3).map((t, n) => fmtRow(t, n + 3)).join('\n')) : null,
    ui.text(`-# ${mine >= 0 ? `${e('alvo')} Você está em **${mine + 1}º** lugar nesta categoria.` : `${e('alvo')} Você ainda não está no top 10 desta categoria.`}`),
    ui.gap(),
    ui.select(`m:rank:${uid}`, 'Trocar categoria', Object.entries(RANKS).map(([k, v]) => ({ label: v.label, value: k, icon: v.icon, default: k === type }))),
    ...ui.footer(ui.btn(`tw:rank:${uid}`, 'Recordes da Torre', { icon: 'castelo' }), menuBtn(uid))
  )));
}

async function component(i, { action, args }, client) {
  switch (action) {
    case 'home': return home(i);
    case 'go': return go(i, client);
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
