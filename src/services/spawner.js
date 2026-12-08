'use strict';
// Aparições de primais selvagens nos canais configurados (por tempo e por atividade).
const Guild = require('../models/Guild');
const Spawn = require('../models/Spawn');
const { SPECIES, RARITY } = require('../data/species');
const { ZONE } = require('../data/world');
const { TYPES } = require('../data/types');
const { wildFor } = require('../engine/generate');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { ts } = require('../util/format');
const { getConfig, artMap } = require('./guilds');
const { log } = require('./logger');

const nextAt = new Map();
const activity = new Map();
let timer = null;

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
  cfg.stats.spawns++; await cfg.save().catch(() => {});
  const species = SPECIES[creature.speciesId];
  log(client, guildId, 'aparicao', 'Primal apareceu', [`**${species.name}** Nv. ${creature.level} em <#${channelId}> • ${ZONE[zone].name}`]);
  if (creature.shiny || ['lendario', 'mitico'].includes(species.rarity)) log(client, guildId, 'raro', 'Aparição especial!', [`${creature.shiny ? `${e('brilho')} **Brilhante** ` : ''}**${species.name}** (${RARITY[species.rarity].name}) apareceu em <#${channelId}>!`]);
  return sp;
}

async function spawnPayload(sp, cfg) {
  cfg = cfg || await getConfig(sp.guildId);
  const c = sp.creature;
  const species = SPECIES[c.speciesId];
  const rar = RARITY[species.rarity];
  const resolvedName = sp.resolvedBy ? `Treinador: ${(await safeUserTag(sp.resolvedBy))}` : null;
  const img = await cards.spawnCard(c, sp.zone, { status: sp.status, by: resolvedName, expiresIn: sp.status === 'active' ? `${Math.max(1, Math.ceil((new Date(sp.expiresAt) - Date.now()) / 60000))} min` : null, art: artMap(cfg)[c.speciesId] });
  const types = species.types.map(t => `${typeE(t)} ${TYPES[t].name}`).join('  ');
  const titles = { active: ['mapa', 'Um primal selvagem apareceu!'], captured: ['capsula', 'Primal capturado!'], fled: ['fugir', 'O primal fugiu...'], defeated: ['desmaio', 'O primal foi derrotado'] };
  const [icon, title] = titles[sp.status];
  const lines = [`**${species.name}** • Nv. ${c.level} • ${types}`, `${e(`r_${species.rarity}`)} ${rar.name}${c.shiny ? `  ${e('brilho')} **Brilhante!**` : ''}`];
  if (sp.status === 'active') {
    lines.push(`${e('relogio')} Foge ${ts(sp.expiresAt)}`);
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
  const body = [ui.header(icon, title, ZONE[sp.zone]?.name), ui.gallery('aparicao.png'), ui.text(lines.join('\n')), ...buttons];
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

async function expireOld(client) {
  const old = await Spawn.find({ status: 'active', expiresAt: { $lt: new Date() } }).limit(25);
  // encontros privados expirados simplesmente somem
  for (const sp of old) {
    if (sp.lockedBy && new Date(sp.lockedUntil) > new Date()) continue; // em batalha: espera a trava expirar
    sp.status = 'fled';
    await sp.save();
    await refreshSpawnMessage(client, sp);
  }
}

async function tick(client) {
  try {
    const guilds = await Guild.find({ 'spawn.enabled': true, 'spawn.channels.0': { $exists: true } }).select('guildId').lean();
    for (const { guildId } of guilds) {
      if (!client.guilds.cache.has(guildId)) continue;
      const cfg = await getConfig(guildId);
      if (!nextAt.has(guildId)) { schedule(cfg); continue; }
      if (Date.now() < nextAt.get(guildId)) continue;
      schedule(cfg);
      const ch = cfg.spawn.channels[Math.floor(Math.random() * cfg.spawn.channels.length)];
      const busy = await Spawn.exists({ guildId, channelId: ch.id, status: 'active', private: { $ne: true } });
      if (!busy) await spawn(client, guildId, ch.id);
    }
    await expireOld(client);
  } catch (err) { console.error('[Spawn] Tick falhou:', err.message); }
}

// Aparição por atividade no chat
async function onMessage(client, message) {
  if (!message.guild || message.author.bot) return;
  const cfg = await getConfig(message.guild.id);
  if (!cfg.spawn.enabled || !cfg.spawn.channels.length || !cfg.spawn.messagesPerSpawn) return;
  const n = (activity.get(message.guild.id) || 0) + 1;
  if (n < cfg.spawn.messagesPerSpawn) { activity.set(message.guild.id, n); return; }
  activity.set(message.guild.id, 0);
  const target = cfg.spawn.channels.find(c => c.id === message.channelId) || cfg.spawn.channels[Math.floor(Math.random() * cfg.spawn.channels.length)];
  const busy = await Spawn.exists({ guildId: message.guild.id, channelId: target.id, status: 'active', private: { $ne: true } });
  if (!busy) await spawn(client, message.guild.id, target.id);
}

function start(client) {
  clientRef = client;
  if (timer) clearInterval(timer);
  timer = setInterval(() => tick(client), 30_000);
  tick(client);
}

const reschedule = cfg => schedule(cfg);

module.exports = { start, spawn, spawnPayload, refreshSpawnMessage, onMessage, reschedule };
