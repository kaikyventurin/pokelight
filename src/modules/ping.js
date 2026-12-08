'use strict';
// /ping e p!ping — latência do bot (gateway, resposta e banco), tempo online e memória, com imagem gerada.
const { SlashCommandBuilder } = require('discord.js');
const mongoose = require('mongoose');
const pf = require('../render/profile');
const ui = require('../util/v2');
const { e } = require('../util/emojis');

function uptimeText(sec) {
  const d = Math.floor(sec / 86400); const h = Math.floor((sec % 86400) / 3600); const m = Math.floor((sec % 3600) / 60);
  return [d ? `${d}d` : null, h ? `${h}h` : null, `${m}min`].filter(Boolean).join(' ');
}

async function dbPing() {
  try {
    if (mongoose.connection.readyState !== 1) return -1;
    const t0 = performance.now();
    await mongoose.connection.db.admin().ping();
    return performance.now() - t0;
  } catch { return -1; }
}

async function show(i, client) {
  const started = i.createdTimestamp || Date.now();
  const db = await dbPing();
  const api = Math.max(0, Date.now() - started);
  const gateway = client?.ws?.ping >= 0 ? client.ws.ping : -1;
  const data = {
    gateway, api, db,
    uptime: uptimeText(Math.floor(process.uptime())),
    memory: Math.round(process.memoryUsage().rss / 1048576),
    guilds: client?.guilds?.cache?.size ?? 0
  };
  const img = await pf.pingCard(data);
  const ms = v => (v < 0 ? 'indisponível' : `**${Math.round(v)} ms**`);
  return ui.send(i, ui.view(ui.container(
    ui.header('ping', 'Pong!', 'Como o Primalis está respondendo agora'),
    ui.gallery('ping.png'),
    ui.text([
      `${e('sinal')} Gateway do Discord: ${ms(gateway)}`,
      `${e('velocidade')} Tempo de resposta: ${ms(api)}`,
      `${e('banco')} Banco de dados: ${ms(db)}`,
      `${e('relogio')} Online há **${data.uptime}** • ${e('cpu')} **${data.memory} MB** • ${e('servidor')} **${data.guilds}** servidor(es)`
    ].join('\n')),
    ui.sep(),
    ui.row(ui.btn('pg:ref:0', 'Atualizar', { icon: 'atualizar' }), ui.btn(`m:home:${i.user.id}`, 'Jogar', { style: 'primary', icon: 'home' }))
  ), { files: [ui.file(img, 'ping.png')] }));
}

const commands = [{
  data: new SlashCommandBuilder().setName('ping').setDescription('Veja a latência e o status do Primalis.'),
  run: show
}];

async function component(i, { action }, client) {
  if (action === 'ref') return show(i, client);
}

module.exports = { ns: 'pg', commands, component };
