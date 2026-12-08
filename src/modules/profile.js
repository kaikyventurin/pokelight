'use strict';
const { SlashCommandBuilder } = require('discord.js');
// /perfil e p!perfil: resumo com imagem, equipe, conquistas e missões; personalização do visual, nome/bio, título e exclusão da conta.
const Trainer = require('../models/Trainer');
const Creature = require('../models/Creature');
const Battle = require('../models/Battle');
const Trade = require('../models/Trade');
const Spawn = require('../models/Spawn');
const { SKINS, HAIR_STYLES, HAIR_COLORS, EYE_COLORS, OUTFITS, ACCESSORIES, THEMES, TITLES, meetsReq } = require('../data/cosmetics');
const cards = require('../render/cards');
const pf = require('../render/profile');
const { SPECIES } = require('../data/species');
const { ITEMS } = require('../data/items');
const journey = require('../services/journey');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { fmt, ts } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const { log } = require('../services/logger');
const { menuBtn, userPicker } = require('./common');

const FIELDS = {
  skin: { label: 'Tom de pele', list: SKINS, icon: 'paleta' },
  hair: { label: 'Cabelo', list: HAIR_STYLES, icon: 'perfil' },
  hairColor: { label: 'Cor do cabelo', list: HAIR_COLORS, icon: 'paleta' },
  eyes: { label: 'Cor dos olhos', list: EYE_COLORS, icon: 'paleta' },
  outfit: { label: 'Roupa', list: OUTFITS, icon: 'roupa' },
  accessory: { label: 'Acessório', list: ACCESSORIES, icon: 'brilhinho' },
  theme: { label: 'Tema do cartão', list: THEMES, icon: 'imagem' },
  title: { label: 'Título', list: TITLES, icon: 'premio' }
};

const LOOK_KEYS = ['skin', 'hair', 'hairColor', 'eyes', 'outfit', 'accessory'];

const TABS = {
  resumo: { label: 'Resumo', icon: 'perfil' },
  equipe: { label: 'Equipe', icon: 'grupo' },
  conquistas: { label: 'Conquistas', icon: 'premio' },
  missoes: { label: 'Missões', icon: 'missao', self: true }
};

function claimText(r) {
  if (!r.count) return null;
  const items = Object.entries(r.items).map(([id, q]) => `${q}× ${ITEMS[id].name}`);
  return [
    `${e('diario')} Você coletou **${r.count}** recompensa(s): ${r.names.map(n => `**${n}**`).join(', ')}.`,
    `${e('moedas')} +${fmt(r.money)} moedas  •  ${e('xp')} +${fmt(r.xp)} XP${items.length ? `  •  ${e('pacote')} ${items.join(', ')}` : ''}`,
    r.levelAfter > r.levelBefore ? `${e('nivel')} Você subiu para o **nível ${r.levelAfter}** de treinador!` : null
  ].filter(Boolean).join('\n');
}

async function view(i, targetId, tab = 'resumo', notice) {
  targetId = targetId || i.user.id;
  const uid = i.user.id;
  const self = targetId === uid;
  if (!TABS[tab] || (TABS[tab].self && !self)) tab = 'resumo';
  const t = await trainers.requireTrainer(i, targetId);
  const cfg = await getConfig(i.guildId);
  const arts = artMap(cfg);
  const party = (await creatures.party(i.guildId, targetId)).map(c => c.toObject());
  const lv = journey.level(t);
  const title = (TITLES.find(x => x.id === t.look.title) || TITLES[0]).name;
  const body = [];
  let img; let file;

  if (tab === 'resumo') {
    const total = await Creature.countDocuments({ guildId: i.guildId, ownerId: targetId, isEgg: false });
    const missions = self ? journey.missions(t) : null;
    img = await pf.profileCard(t.toObject(), { party, arts, lv, totalCreatures: total, achievements: journey.achievementTotals(t), missions });
    file = 'perfil.png';
    body.push(ui.text(`${e('perfil')} <@${targetId}>${t.bio ? `\n-# “${t.bio}”` : ''}`));
    body.push(ui.title('nivel', 'Jornada'));
    body.push(ui.fields([
      ['nivel', `Nível ${lv.level} de treinador`, lv.max ? 'máximo!' : `${ui.meter(lv.pct, 10)} ${fmt(lv.into)}/${fmt(lv.need)} XP`],
      ['moedas', 'Moedas', fmt(t.money)],
      ['insignia', 'Insígnias', `${t.badges.length}/8${t.leagueWins ? ` • ${e('coroa')} campeão ${t.leagueWins}×` : ''}`],
      ['castelo', 'Torre Primal', t.tower?.best ? `recorde no andar ${t.tower.best}` : 'ainda não escalou']
    ]));
    body.push(ui.title('grafico', 'Estatísticas'));
    body.push(ui.text([
      `${e('pata')} **${total}** primais • ${e('capsula')} **${fmt(t.stats.captures)}** capturas • ${e('codex')} **${t.codex.caught.length}** espécies • ${e('brilho')} **${fmt(t.stats.shinies || 0)}** brilhantes`,
      `${e('batalha')} **${fmt(t.stats.battlesWon)}** vitórias • ${e('trofeu')} PvP **${t.stats.pvpWins}V/${t.stats.pvpLosses}D** • ${e('troca')} **${fmt(t.stats.trades)}** trocas`,
      `${e('explorar')} **${fmt(t.stats.explorations)}** explorações • ${e('acampamento')} **${fmt(t.stats.expeditions)}** expedições • ${e('coracao')} **${fmt(t.stats.cares)}** cuidados`
    ].join('\n')));
    const done = journey.achievementTotals(t);
    if (self && (done.claimable || missions?.claimable)) body.push(ui.text(`${e('diario')} Você tem recompensas para coletar em ${[done.claimable ? '**Conquistas**' : null, missions?.claimable ? '**Missões**' : null].filter(Boolean).join(' e ')}!`));
  }

  if (tab === 'equipe') {
    img = await cards.teamCard(party, { trainerName: t.name, arts });
    file = 'equipe.png';
    body.push(ui.text(party.map((c, n) => {
      if (c.isEgg) return `\`${n + 1}\` ${e('ovo')} **Ovo**`;
      const sp = SPECIES[c.speciesId];
      const st = creatures.statsOf(c);
      const xp = cards.xpProgress(c);
      return `\`${n + 1}\` ${typeE(sp.types[0])} **${c.nickname || sp.name}**${c.nickname ? ` (${sp.name})` : ''} • **Nv. ${c.level}** • ${c.hp}/${st.hp} PV${c.level >= 120 ? '' : ` • ${fmt(xp.need - xp.cur)} XP para o Nv. ${c.level + 1}`}${c.shiny ? ` ${e('brilho')}` : ''}`;
    }).join('\n') || 'A equipe está vazia.'));
  }

  if (tab === 'conquistas') {
    const list = journey.achievements(t);
    const tot = journey.achievementTotals(t);
    img = await pf.achievementsCard(list, { name: t.name, ...tot });
    file = 'conquistas.png';
    body.push(ui.text(list.map(a => `${e(a.complete ? 'verificado' : a.reached ? 'premio' : 'cadeado')} **${a.name}** ${a.reached ? journey.TIER_NAMES[a.reached - 1] : ''} — ${a.complete ? 'todas conquistadas' : `${a.label} (${fmt(a.value)}/${fmt(a.next)})`}${a.claimable ? ` • ${e('diario')} **${a.claimable} para coletar**` : ''}`).join('\n')));
    body.push(ui.text(`-# Cada nível de conquista rende moedas e XP de treinador: ${[1, 2, 3, 4].map(n => `${journey.TIER_NAMES[n - 1]} = ${journey.rewardText(journey.tierReward(n))}`).join(' • ')}.`));
    if (self) body.push(ui.row(ui.btn(`pf:acl:${uid}`, tot.claimable ? `Coletar recompensas (${tot.claimable})` : 'Nada para coletar', { style: 'success', icon: 'diario', disabled: !tot.claimable })));
  }

  if (tab === 'missoes') {
    const st = journey.missions(t);
    img = await pf.missionsCard(st, { name: t.name, rewardLine: journey.rewardText });
    file = 'missoes.png';
    const line = m => `${e(m.claimed ? 'sim' : m.done ? 'diario' : 'alvo')} **${m.text}**\n${ui.meter(Math.min(1, m.value / m.goal), 10)} ${fmt(Math.min(m.value, m.goal))}/${fmt(m.goal)}${m.claimed ? ' • coletada' : m.done ? ' • **pronta!**' : ''}\n-# Prêmio: ${journey.rewardText(m.reward)}`;
    body.push(ui.text(`### ${e('dia')} Diárias\n${st.daily.map(line).join('\n')}\n-# Novas missões ${ts(st.dayEndsAt, 'R')}.`));
    if (st.weekly) body.push(ui.text(`### ${e('semana')} Semanal\n${line(st.weekly)}\n-# Nova missão semanal ${ts(st.weekEndsAt, 'R')}.`));
    body.push(ui.row(ui.btn(`pf:mcl:${uid}`, st.claimable ? `Coletar recompensas (${st.claimable})` : 'Nada para coletar', { style: 'success', icon: 'diario', disabled: !st.claimable })));
  }

  return ui.send(i, ui.view(ui.container(
    ui.hero(TABS[tab].icon, `${self ? 'Seu perfil' : `Treinador ${t.name}`} — ${TABS[tab].label}`, `${title} • Nível ${lv.level} • jornada iniciada ${ts(t.createdAt, 'D')}`),
    notice ? ui.text(notice) : null,
    ui.gallery(file),
    body,
    ui.sep(),
    ui.row(
      ...Object.entries(TABS).filter(([, v]) => self || !v.self).map(([k, v]) => ui.btn(`pf:tab:${uid}:${targetId}:${k}`, v.label, { style: k === tab ? 'primary' : 'secondary', icon: v.icon })),
      ui.btn(`pf:tab:${uid}:${targetId}:${tab}:r`, null, { icon: 'atualizar' })
    ),
    self ? ui.row(
      ui.btn(`pf:look:${uid}`, 'Visual', { icon: 'roupa' }),
      ui.btn(`pf:title:${uid}`, 'Título e tema', { icon: 'premio' }),
      ui.btn(`pf:edit:${uid}`, 'Nome e bio', { icon: 'editar' }),
      ui.btn(`pf:del:${uid}`, 'Excluir conta', { style: 'danger', icon: 'lixo' })
    ) : null,
    ui.row(self ? null : ui.btn(`pf:view:${uid}:${uid}`, 'Meu perfil', { icon: 'perfil' }), ui.btn(`pf:who:${uid}`, 'Ver outro treinador', { icon: 'busca' }), menuBtn(uid))
  ), { files: [ui.file(img, file)] }));
}

async function claim(i, kind) {
  const t = await trainers.requireTrainer(i);
  const r = kind === 'a' ? journey.claimAchievements(t) : journey.claimMissions(t);
  if (!r.count) throw new UserError('Não há recompensas prontas para coletar.', { icon: 'diario' });
  await t.save();
  return view(i, i.user.id, kind === 'a' ? 'conquistas' : 'missoes', claimText(r));
}

function fieldSelect(uid, key, t) {
  const f = FIELDS[key];
  const cur = t.look[key];
  return ui.select(`pf:set:${uid}:${key}`, f.label, f.list.map(o => {
    const ok = meetsReq(o.req, t);
    return { label: `${o.name}${ok ? '' : ' (bloqueado)'}`, value: o.id, description: ok ? (o.id === cur ? 'Em uso' : undefined) : `Requer: ${o.reqText}`, icon: ok ? f.icon : 'cadeado', default: o.id === cur };
  }));
}

async function look(i, notice) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const img = await cards.avatarPreview(t.look.toObject ? t.look.toObject() : t.look);
  return ui.send(i, ui.view(ui.container(
    ui.hero('roupa', 'Personalizar visual', 'As mudanças aparecem na hora no seu cartão de treinador'),
    notice ? ui.text(notice) : null,
    ui.gallery('visual.png'),
    ...LOOK_KEYS.map(k => fieldSelect(uid, k, t)),
    ui.row(ui.btn(`pf:title:${uid}`, 'Título e tema', { icon: 'premio' }), ui.btn(`pf:rand:${uid}`, 'Aleatório', { icon: 'atualizar' }), ui.btn(`pf:view:${uid}:${uid}`, 'Ver cartão', { style: 'success', icon: 'perfil' }), menuBtn(uid))
  ), { files: [ui.file(img, 'visual.png')] }));
}

async function titles(i, notice) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const unlocked = TITLES.filter(x => meetsReq(x.req, t));
  return ui.send(i, ui.view(ui.container(
    ui.hero('premio', 'Título e tema', `${unlocked.length}/${TITLES.length} títulos desbloqueados`),
    notice ? ui.text(notice) : null,
    ui.text(TITLES.map(x => `${e(meetsReq(x.req, t) ? 'sim' : 'cadeado')} **${x.name}**${x.reqText ? ` — ${x.reqText}` : ''}`).join('\n')),
    fieldSelect(uid, 'title', t),
    fieldSelect(uid, 'theme', t),
    ui.row(ui.btn(`pf:look:${uid}`, 'Visual', { icon: 'roupa' }), ui.btn(`pf:view:${uid}:${uid}`, 'Ver cartão', { style: 'success', icon: 'perfil' }), menuBtn(uid))
  )));
}

async function set(i, key) {
  const f = FIELDS[key];
  if (!f) throw new UserError('Opção inválida.');
  const t = await trainers.requireTrainer(i);
  const opt = f.list.find(o => o.id === i.values?.[0]);
  if (!opt) throw new UserError('Opção inválida.');
  if (!meetsReq(opt.req, t)) throw new UserError(`**${opt.name}** está bloqueado. Requer: ${opt.reqText}.`, { icon: 'cadeado' });
  t.look[key] = opt.id;
  await t.save();
  const msg = `${e('sim')} ${f.label}: **${opt.name}**.`;
  return ['title', 'theme'].includes(key) ? titles(i, msg) : look(i, msg);
}

async function randomize(i) {
  const t = await trainers.requireTrainer(i);
  for (const k of LOOK_KEYS) {
    const opts = FIELDS[k].list.filter(o => meetsReq(o.req, t));
    t.look[k] = opts[Math.floor(Math.random() * opts.length)].id;
  }
  await t.save();
  return look(i, `${e('atualizar')} Visual sorteado!`);
}

async function editModal(i) {
  const t = await trainers.requireTrainer(i);
  return i.showModal(ui.modal(`pf:editm:${i.user.id}`, 'Nome e bio',
    ui.input('nome', 'Nome de treinador', { value: t.name, min: 2, max: 24 }),
    ui.input('bio', 'Bio (aparece no cartão)', { value: t.bio, paragraph: true, required: false, max: 120 })));
}
const clean = (s, max) => String(s || '').replace(/[<>@*_~`|#\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

async function edit(i) {
  const t = await trainers.requireTrainer(i);
  const name = clean(ui.field(i, 'nome'), 24);
  if (name.length < 2) throw new UserError('O nome precisa ter pelo menos 2 caracteres.');
  t.name = name;
  t.bio = clean(ui.field(i, 'bio'), 120);
  await t.save();
  return view(i, i.user.id);
}

// ── Exclusão de conta ──
async function deleteAsk(i) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const total = await Creature.countDocuments({ guildId: i.guildId, ownerId: uid });
  return ui.send(i, ui.view(ui.container(
    ui.hero('alerta', 'Excluir sua conta de treinador?', 'Esta ação é permanente'),
    ui.text([
      `Tudo será apagado **neste servidor**:`,
      `${e('pata')} **${total}** primais (equipe, caixa, criadouro e ovos)`,
      `${e('moedas')} **${fmt(t.money)}** moedas e todos os itens da mochila`,
      `${e('insignia')} **${t.badges.length}** insígnias, Códex, estatísticas e visual`,
      '',
      `Depois disso, você pode começar de novo com **/jogar**. Para confirmar, clique abaixo e digite **EXCLUIR**.`
    ].join('\n')),
    ui.row(ui.btn(`pf:delask:${uid}`, 'Excluir minha conta', { style: 'danger', icon: 'lixo' }), ui.btn(`pf:view:${uid}:${uid}`, 'Cancelar', { icon: 'voltar' }))
  )));
}

function deleteModal(i) {
  return i.showModal(ui.modal(`pf:delm:${i.user.id}`, 'Confirmar exclusão', ui.input('ok', 'Digite EXCLUIR para confirmar', { max: 10, placeholder: 'EXCLUIR' })));
}

async function wipe(guildId, userId) {
  const [cr] = await Promise.all([
    Creature.deleteMany({ guildId, ownerId: userId }),
    Trainer.deleteOne({ guildId, userId }),
    Battle.updateMany({ guildId, users: userId, active: true }, { active: false }),
    Trade.updateMany({ guildId, status: { $in: ['pending', 'open'] }, $or: [{ 'a.userId': userId }, { 'b.userId': userId }] }, { status: 'cancelled' }),
    Spawn.updateMany({ guildId, lockedBy: userId }, { lockedBy: null, lockedUntil: null })
  ]);
  return cr.deletedCount || 0;
}

async function doDelete(i, client) {
  if (String(ui.field(i, 'ok') || '').trim().toUpperCase() !== 'EXCLUIR') throw new UserError('Confirmação incorreta. Nada foi apagado.', { icon: 'nao' });
  const t = await trainers.requireTrainer(i);
  const n = await wipe(i.guildId, i.user.id);
  log(client, i.guildId, 'conta', 'Conta excluída', [`${e('del_user')} <@${i.user.id}> (${t.name}) excluiu a conta: ${n} primais apagados.`]);
  return ui.send(i, ui.view(ui.container(
    ui.hero('del_user', 'Conta excluída', 'Sua jornada foi apagada'),
    ui.text(`Todos os seus dados de Primalis neste servidor foram removidos (${n} primais). Quando quiser recomeçar, use **/jogar**.`)
  )));
}

async function component(i, { action, args }, client) {
  switch (action) {
    case 'tab': return view(i, args[0], args[1]);
    case 'acl': return claim(i, 'a');
    case 'mcl': return claim(i, 'm');
    case 'who': return userPicker(i, { icon: 'busca', title: 'Ver treinador', sub: 'Cartão, insígnias e equipe de outra pessoa', customId: `pf:whou:${i.user.id}` });
    case 'whou': return view(i, i.values?.[0]);
    case 'view': return view(i, args[0]);
    case 'look': return look(i);
    case 'title': return titles(i);
    case 'set': return set(i, args[0]);
    case 'rand': return randomize(i);
    case 'edit': return editModal(i);
    case 'editm': return edit(i);
    case 'del': return deleteAsk(i);
    case 'delask': return deleteModal(i);
    case 'delm': return doDelete(i, client);
  }
}

const commands = [{
  data: new SlashCommandBuilder().setName('perfil').setDescription('Veja seu perfil de treinador (ou o de outra pessoa): nível, equipe, conquistas e missões.')
    .addUserOption(o => o.setName('usuario').setDescription('Treinador para ver')),
  run: i => view(i, i.options?.getUser?.('usuario')?.id)
}];

module.exports = { ns: 'pf', commands, component, noDefer: new Set(['edit', 'delask']), wipe, view };
