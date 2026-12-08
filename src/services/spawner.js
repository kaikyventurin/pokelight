'use strict';
// Aparições de primais selvagens nos canais configurados (por tempo e por atividade).
const Guild = require('../models/Guild');
const Spawn = require('../models/Spawn');
const { SPECIES, RARITY, LEGEND } = require('../data/species');
const { ZONE } = require('../data/world');
const { TYPES, typeNames } = require('../data/types');
const { wildFor } = require('../engine/generate');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, typeE, typesE } = require('../util/emojis');
const { ts } = require('../util/format');
const { getConfig, artMap } = require('./guilds');
const { log } = require('./logger');

const nextAt = new Map();
const activity = new Map();
const fleeTimers = new Map();
let timer = null;
let ticking = false;
const TICK_MS = 10_000;

const randBetween = (a, b) => a + Math.random() * Math.max(0, b - a);
function schedule(cfg) {
  const min = Math.max(1, cfg.spawn.intervalMin); const max = Math.max(min, cfg.spawn.intervalMax);
  nextAt.set(cfg.guildId, Date.now() + randBetween(min, max) * 60_000);
}

async function spawn(client, guildId, channelId, opts = {}) {
  const cfg = await getConfig(guildId);
  const chCfg = cfg.spawn.channels.find(c => c.id === channelId);
  const zoneId = opts.zone || (chCfg && chCfg.zone !== 'auto' ? chCfg.zone : null);
  const { zone, creature } = wildFor(zoneId, { speciesId: opts.speciesId, level: opts.level, shiny: opts.shiny, shinyRate: cfg.spawn.shinyRate, legendaries: cfg.spawn.legendaries, legendaryMult: cfg.spawn.legendaryMult });
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased()) return null;
  const sp = await Spawn.create({ guildId, channelId, zone, creature, expiresAt: new Date(Date.now() + cfg.spawn.despawnMinutes * 60_000) });
  const payload = await spawnPayload(sp, cfg);
  if (cfg.spawn.pingRoleId) { payload.components.unshift(ui.text(`<@&${cfg.spawn.pingRoleId}>`)); payload.allowedMentions = { roles: [cfg.spawn.pingRoleId] }; }
  const msg = await channel.send(payload).catch(err => { console.error('[Spawn] Falha ao enviar:', err.message); return null; });
  if (!msg) { await sp.deleteOne(); return null; }
  sp.messageId = msg.id;
  await sp.save();
  scheduleFlee(client, sp);
  cfg.stats.spawns++; await cfg.save().catch(() => {});
  const species = SPECIES[creature.speciesId];
  log(client, guildId, 'aparicao', 'Primal apareceu', [`**${species.name}** Nv. ${creature.level} em <#${channelId}> • ${ZONE[zone].name}`]);
  if (creature.shiny || LEGEND.includes(species.rarity)) log(client, guildId, 'raro', 'Aparição especial!', [`${creature.shiny ? `${e('brilho')} **Brilhante** ` : ''}**${species.name}** (${RARITY[species.rarity].name}) apareceu em <#${channelId}>!`]);
  return sp;
}

async function spawnPayload(sp, cfg) {
  cfg = cfg || await getConfig(sp.guildId);
  const c = sp.creature;
  const species = SPECIES[c.speciesId];
  const rar = RARITY[species.rarity];
  const resolvedName = sp.resolvedBy ? `Treinador: ${(await safeUserTag(sp.resolvedBy))}` : null;
  const img = await cards.spawnCard(c, sp.zone, { status: sp.status, by: resolvedName, expiresIn: sp.status === 'active' ? `${Math.max(1, Math.ceil((new Date(sp.expiresAt) - Date.now()) / 60000))} min` : null, art: artMap(cfg)[c.speciesId] });
  const types = typesE(species.types, true);
  const titles = { active: ['mapa', 'Um primal selvagem apareceu!'], captured: ['capsula', 'Primal capturado!'], fled: ['fugir', 'O primal fugiu...'], defeated: ['desmaio', 'O primal foi derrotado'] };
  const [icon, title] = titles[sp.status];
  const lines = [`**${species.name}** • Nv. ${c.level} • ${types}`, `${e(`r_${species.rarity}`)} ${rar.name}${c.shiny ? `  ${e('brilho')} **Brilhante!**` : ''}`];
  if (sp.status === 'active') {
    lines.push(`${e('relogio')} Foge ${ts(sp.expiresAt)}`);
    lines.push('-# O nível se ajusta a cada treinador: até o limite da cidade e perto do primal mais forte da equipe.');
    if (sp.lockedBy && new Date(sp.lockedUntil) > new Date()) lines.push(`${e('batalha')} Em batalha com <@${sp.lockedBy}>`);
  } else if (sp.resolvedBy) lines.push(`${e('perfil')} ${sp.status === 'captured' ? 'Capturado' : 'Derrotado'} por <@${sp.resolvedBy}>`);
  const locked = sp.lockedBy && new Date(sp.lockedUntil) > new Date();
  const buttons = sp.status === 'active'
    ? [ui.row(
      ui.btn(`s:fight:0:${sp._id}`, locked ? 'Em batalha' : 'Batalhar', { style: 'primary', icon: 'batalha', disabled: locked }),
      ui.btn(`s:throw:0:${sp._id}`, 'Lançar cápsula', { style: 'success', icon: 'capsula', disabled: locked }),
      ui.btn(`s:info:0:${sp._id}`, 'Códex', { icon: 'codex' })
    )]
    : [];
  const body = [ui.hero(icon, title, ZONE[sp.zone]?.name), ui.gallery('aparicao.png'), ui.text(lines.join('\n')), ...buttons];
  return ui.view(ui.container(body), { files: [ui.file(img, 'aparicao.png')] });
}

let clientRef = null;
async function safeUserTag(id) {
  try { const u = await clientRef.users.fetch(id); return u.globalName || u.username; } catch { return 'Treinador'; }
}

async function refreshSpawnMessage(client, sp) {
  if (!sp.messageId) return; // encontros privados (expedições) não têm mensagem pública
  try {
    const channel = await client.channels.fetch(sp.channelId);
    const msg = await channel.messages.fetch(sp.messageId);
    const payload = await spawnPayload(sp);
    await msg.edit({ components: payload.components, files: payload.files, attachments: [], flags: ui.V2, allowedMentions: { parse: [] } });
  } catch (err) { if (err.code !== 10008) console.error('[Spawn] Atualização falhou:', err.message); }
}

// Marca como fugido (de forma atômica, para não brigar com uma captura no mesmo instante) e atualiza a mensagem.
async function flee(client, id) {
  const now = new Date();
  const sp = await Spawn.findOneAndUpdate(
    { _id: id, status: 'active', expiresAt: { $lte: now }, $or: [{ lockedBy: null }, { lockedUntil: null }, { lockedUntil: { $lte: now } }] },
    { status: 'fled' }, { new: true }
  ).catch(() => null);
  if (sp) await refreshSpawnMessage(client, sp);
  return sp;
}

// Cada aparição pública agenda a própria fuga, para a mensagem mudar na hora certa (e não no próximo ciclo).
function scheduleFlee(client, sp, at = sp.expiresAt) {
  const id = String(sp._id);
  clearTimeout(fleeTimers.get(id));
  const ms = Math.max(0, new Date(at) - Date.now()) + 250;
  if (ms > 2 ** 31 - 1) return;
  const h = setTimeout(async () => {
    fleeTimers.delete(id);
    const done = await flee(client, id);
    if (done) return;
    // ainda em batalha: tenta de novo quando a trava acabar
    const cur = await Spawn.findById(id).lean().catch(() => null);
    if (cur?.status === 'active' && cur.lockedUntil) scheduleFlee(client, cur, cur.lockedUntil);
  }, ms);
  h.unref?.();
  fleeTimers.set(id, h);
}

async function expireOld(client) {
  const now = new Date();
  const old = await Spawn.find({ status: 'active', expiresAt: { $lt: now }, $or: [{ lockedBy: null }, { lockedUntil: null }, { lockedUntil: { $lte: now } }] }).select('_id').limit(50).lean();
  await Promise.all(old.map(sp => flee(client, sp._id).catch(() => null)));
}

// Escolhe um canal configurado sem aparição ativa (null se todos estiverem ocupados).
async function freeChannel(guildId, channels) {
  const busy = new Set((await Spawn.find({ guildId, status: 'active', private: { $ne: true } }).select('channelId').lean()).map(s => s.channelId));
  const free = channels.filter(c => !busy.has(c.id));
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}

async function tickGuild(client, guildId) {
  const cfg = await getConfig(guildId);
  if (!nextAt.has(guildId)) { schedule(cfg); return; }
  if (Date.now() < nextAt.get(guildId)) return;
  const ch = await freeChannel(guildId, cfg.spawn.channels);
  // todos os canais ocupados: tenta de novo no próximo ciclo, sem perder a vez
  if (!ch) return;
  schedule(cfg);
  await spawn(client, guildId, ch.id);
}

async function tick(client) {
  if (ticking) return;
  ticking = true;
  try {
    await expireOld(client);
    const guilds = await Guild.find({ 'spawn.enabled': true, 'spawn.channels.0': { $exists: true } }).select('guildId').lean();
    await Promise.all(guilds.filter(g => client.guilds.cache.has(g.guildId)).map(g => tickGuild(client, g.guildId).catch(err => console.error('[Spawn] Servidor falhou:', err.message))));
  } catch (err) { console.error('[Spawn] Tick falhou:', err.message); } finally { ticking = false; }
}

// Aparição por atividade no chat
async function onMessage(client, message) {
  if (!message.guild || message.author.bot) return;
  const cfg = await getConfig(message.guild.id);
  if (!cfg.spawn.enabled || !cfg.spawn.channels.length || !cfg.spawn.messagesPerSpawn) return;
  const n = (activity.get(message.guild.id) || 0) + 1;
  if (n < cfg.spawn.messagesPerSpawn) { activity.set(message.guild.id, n); return; }
  activity.set(message.guild.id, 0);
  const here = cfg.spawn.channels.find(c => c.id === message.channelId);
  const hereBusy = here && await Spawn.exists({ guildId: message.guild.id, channelId: here.id, status: 'active', private: { $ne: true } });
  const target = here && !hereBusy ? here : await freeChannel(message.guild.id, cfg.spawn.channels);
  if (target) await spawn(client, message.guild.id, target.id);
}

function start(client) {
  clientRef = client;
  if (timer) clearInterval(timer);
  timer = setInterval(() => tick(client), TICK_MS);
  // aparições que ficaram ativas de antes do reinício também fogem no horário certo
  Spawn.find({ status: 'active', private: { $ne: true }, messageId: { $ne: null } }).select('_id expiresAt').lean()
    .then(list => list.forEach(sp => scheduleFlee(client, sp))).catch(() => {});
  tick(client);
}

const reschedule = cfg => schedule(cfg);

module.exports = { start, spawn, spawnPayload, refreshSpawnMessage, onMessage, reschedule };
