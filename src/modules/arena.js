'use strict';
// Arenas e Liga (pela central do /jogar) — oito líderes de arena em sequência e a Liga com quatro Elites e o Campeão.
const { ARENAS, LEAGUE, ZONES } = require('../data/world');
const { SPECIES } = require('../data/species');
const { TYPES } = require('../data/types');
const { generateCreature } = require('../engine/generate');
const scenes = require('../render/scenes');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { fmt } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const battles = require('../services/battles');
const { menuBtn } = require('./common');

const unlocked = (t, idx) => ARENAS.slice(0, idx).every(a => t.badges.includes(a.id));

// Equipe de um líder: genes altos e golpes de acordo com o nível
function leaderTeam(list, quality = 20) {
  return list.map(([sid, lvl]) => {
    const genes = Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, quality + Math.floor(Math.random() * (32 - quality))]));
    const c = generateCreature(sid, lvl, { shinyRate: 1e9, genes });
    // pontos de treino equilibrados, dentro do mesmo limite dos jogadores (510 no total)
    return { ...c, training: Object.fromEntries(Object.keys(genes).map(k => [k, Math.min(85, Math.floor(lvl * 1.4))])) };
  });
}

async function home(i) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.arena) throw new UserError('As arenas estão desativadas neste servidor.', { icon: 'cadeado' });
  const uid = i.user.id;
  const lines = ARENAS.map((a, idx) => {
    const has = t.badges.includes(a.id);
    const open = unlocked(t, idx);
    return `${e(has ? 'insignia' : open ? 'arena' : 'cadeado')} **${idx + 1}. ${a.leader}** — ${a.title} • ${typeE(a.type)} ${TYPES[a.type].name} • ${has ? `**${a.badge}** conquistada` : open ? 'disponível' : 'bloqueada'}`;
  });
  const next = ARENAS.findIndex(a => !t.badges.includes(a.id));
  return ui.send(i, ui.view(ui.container(
    ui.header('arena', 'Arenas de Primalis', `${t.badges.length}/8 insígnias`),
    ui.text(lines.join('\n')),
    ui.text(`-# As arenas devem ser vencidas em ordem. Cada insígnia abre novas zonas para explorar. Com as 8, a **Liga** te espera.`),
    ui.sep(),
    ui.select(`a:view:${uid}`, 'Ver uma arena', ARENAS.map((a, idx) => ({ label: `${idx + 1}. ${a.leader} — ${TYPES[a.type].name}`, value: a.id, description: t.badges.includes(a.id) ? `${a.badge} conquistada` : unlocked(t, idx) ? 'Disponível para desafio' : 'Bloqueada', icon: t.badges.includes(a.id) ? 'insignia' : unlocked(t, idx) ? `t_${a.type}` : 'cadeado', default: idx === next }))),
    ui.row(
      next >= 0 ? ui.btn(`a:view:${uid}:${ARENAS[next].id}`, `Próxima: ${ARENAS[next].leader}`, { style: 'primary', icon: 'arena' }) : null,
      ui.btn(`a:leaguehome:${uid}`, 'Liga', { style: t.badges.length >= 8 ? 'success' : 'secondary', icon: 'liga' }),
      ui.btn(`m:center:${uid}`, 'Centro de Cura', { icon: 'cura' }),
      menuBtn(uid)
    )
  )));
}

async function view(i, arenaId) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const idx = ARENAS.findIndex(a => a.id === arenaId);
  if (idx < 0) throw new UserError('Arena inválida.');
  const a = ARENAS[idx];
  const has = t.badges.includes(a.id);
  const open = unlocked(t, idx);
  const img = await scenes.leaderCard(a, { heading: `ARENA ${idx + 1}  •  ${a.leader.toUpperCase()}`, badgeWon: has, locked: !open, arts: artMap(cfg) });
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('arena', `Arena de ${a.leader}`, `${a.title} • ${TYPES[a.type].name}`),
    ui.gallery('arena.png'),
    ui.text([
      `${e('insignia')} Prêmio: **${a.badge}** + **${fmt(a.money)} moedas**${has ? ` (revanche: ${fmt(Math.floor(a.money * 0.4))} moedas)` : ''}`,
      `${typeE(a.type)} Especialidade: **${TYPES[a.type].name}** — leve primais com vantagem de elemento!`,
      !open ? `${e('cadeado')} Vença **${ARENAS[idx - 1].leader}** primeiro.` : null,
      `-# Na arena não é possível fugir nem capturar. Itens de cura são permitidos.`
    ].filter(Boolean).join('\n')),
    ui.row(
      ui.btn(`a:fight:${uid}:${a.id}`, has ? 'Revanche' : 'Desafiar', { style: 'danger', icon: 'batalha', disabled: !open }),
      ui.btn(`m:center:${uid}`, 'Curar equipe', { icon: 'cura' }),
      ui.btn(`a:home:${uid}`, 'Arenas', { icon: 'voltar' }),
      menuBtn(uid)
    )
  ), { files: [ui.file(img, 'arena.png')] }));
}

async function fight(i, arenaId) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.arena) throw new UserError('As arenas estão desativadas neste servidor.', { icon: 'cadeado' });
  const idx = ARENAS.findIndex(a => a.id === arenaId);
  if (idx < 0) throw new UserError('Arena inválida.');
  if (!unlocked(t, idx)) throw new UserError(`Vença **${ARENAS[idx - 1].leader}** primeiro.`, { icon: 'cadeado' });
  await battles.ensureFree(i);
  const a = ARENAS[idx];
  const has = t.badges.includes(a.id);
  const npc = { name: a.leader, title: a.title, team: leaderTeam(a.team, 16 + idx), money: has ? Math.floor(a.money * 0.4) : a.money, items: { super_pocao: idx >= 2 ? 2 : 1, hiper_pocao: idx >= 5 ? 1 : 0 } };
  const zone = ZONES[Math.min(ZONES.length - 1, idx + 1)].id;
  const doc = await battles.startNpc(i, { npc, zone, context: { arenaId: a.id } });
  doc.state.log.unshift(`{arena} **${a.leader}**: “${a.quote}”`);
  return battles.present(i, doc);
}

async function leagueHome(i) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.league) throw new UserError('A Liga está desativada neste servidor.', { icon: 'cadeado' });
  const uid = i.user.id;
  const ok = t.badges.length >= 8;
  const step = Math.min(t.leagueProgress || 0, LEAGUE.length - 1);
  const cur = LEAGUE[step];
  const img = await scenes.leaderCard(cur, { heading: step === LEAGUE.length - 1 ? 'CAMPEÃO DE PRIMALIS' : `LIGA  •  DESAFIO ${step + 1}/5`, locked: !ok, arts: artMap(cfg), step });
  const lines = LEAGUE.map((l, n) => `${e(n < step ? 'sim' : n === step ? 'espada' : 'cadeado')} **${l.leader}** — ${l.title} • ${typeE(l.type)} ${TYPES[l.type].name}`);
  return ui.send(i, ui.view(ui.container(
    ui.header('liga', 'Liga de Primalis', ok ? `Campeão ${t.leagueWins}× • Desafio atual: ${step + 1}/5` : 'Requer as 8 insígnias'),
    ui.gallery('liga.png'),
    ui.text(lines.join('\n')),
    ui.text(ok ? `-# Vença os 5 desafios seguidos. Uma derrota faz você recomeçar do primeiro. Cure-se entre as lutas!` : `${e('cadeado')} Você tem **${t.badges.length}/8** insígnias. Volte quando tiver todas.`),
    ui.sep(),
    ui.row(
      ui.btn(`a:league:${uid}:${step}`, `Desafiar ${cur.leader}`, { style: 'danger', icon: 'batalha', disabled: !ok }),
      ui.btn(`m:center:${uid}`, 'Curar equipe', { icon: 'cura' }),
      ui.btn(`a:fame:${uid}`, 'Hall da Fama', { icon: 'coroa' }),
      ui.btn(`a:home:${uid}`, 'Arenas', { icon: 'arena' }),
      menuBtn(uid)
    )
  ), { files: [ui.file(img, 'liga.png')] }));
}

async function league(i, step) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.league) throw new UserError('A Liga está desativada neste servidor.', { icon: 'cadeado' });
  if (t.badges.length < 8) throw new UserError('Você precisa das 8 insígnias para entrar na Liga.', { icon: 'cadeado' });
  step = Number(step);
  if (step !== (t.leagueProgress || 0)) throw new UserError(`Seu próximo desafio é **${LEAGUE[t.leagueProgress || 0].leader}**.`, { icon: 'liga' });
  await battles.ensureFree(i);
  const l = LEAGUE[step];
  const npc = { name: l.leader, title: l.title, team: leaderTeam(l.team, 24), money: l.money, items: { hiper_pocao: 2, pocao_maxima: step === LEAGUE.length - 1 ? 2 : 0 } };
  const doc = await battles.startNpc(i, { npc, zone: 'santuario', context: { leagueStep: step } });
  doc.state.log.unshift(`{liga} **${l.leader}**: “${l.quote}”`);
  return battles.present(i, doc);
}

async function fame(i) {
  const Trainer = require('../models/Trainer');
  const champs = await Trainer.find({ guildId: i.guildId, leagueWins: { $gt: 0 } }).sort({ leagueWins: -1 }).limit(10).lean();
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.header('coroa', 'Hall da Fama', 'Os campeões deste servidor'),
    ui.text(champs.map((t, n) => {
      const last = t.hallOfFame?.[t.hallOfFame.length - 1];
      return `${e(n === 0 ? 'coroa' : 'trofeu')} <@${t.userId}> — **${t.leagueWins}×** campeão${last ? `\n-# Último time: ${last.team.map(s => SPECIES[s]?.name || s).join(', ')}` : ''}`;
    }).join('\n') || 'Ninguém venceu a Liga ainda. Será você o primeiro?'),
    ui.row(ui.btn(`a:leaguehome:${uid}`, 'Liga', { icon: 'liga' }), menuBtn(uid))
  )));
}


async function component(i, { action, args }) {
  switch (action) {
    case 'home': return home(i);
    case 'view': return view(i, i.values?.[0] || args[0]);
    case 'fight': return fight(i, args[0]);
    case 'leaguehome': return leagueHome(i);
    case 'league': return league(i, args[0]);
    case 'fame': return fame(i);
  }
}

module.exports = { ns: 'a', component, leaderTeam };
