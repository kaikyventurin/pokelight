'use strict';
// Registro de eventos no canal de logs configurado no painel.
const { getConfig } = require('./guilds');
const ui = require('../util/v2');
const { e } = require('../util/emojis');

const CATEGORIES = {
  captura: { name: 'Capturas', icon: 'capsula' },
  aparicao: { name: 'Aparições', icon: 'mapa' },
  raro: { name: 'Raros e brilhantes', icon: 'brilho' },
  batalha: { name: 'Batalhas PvP', icon: 'batalha' },
  arena: { name: 'Arenas', icon: 'insignia' },
  liga: { name: 'Liga', icon: 'coroa' },
  troca: { name: 'Trocas', icon: 'troca' },
  evolucao: { name: 'Evoluções', icon: 'magia' },
  ovo: { name: 'Criadouro e ovos', icon: 'ovo' },
  loja: { name: 'Loja', icon: 'loja' },
  admin: { name: 'Ações administrativas', icon: 'ferramentas' },
  conta: { name: 'Contas', icon: 'perfil' },
  expedicao: { name: 'Expedições', icon: 'explorar' }
};

async function log(client, guildId, category, title, lines = [], { image } = {}) {
  try {
    const cfg = await getConfig(guildId);
    if (!cfg.logs.channelId || cfg.logs.events.get(category) === false) return;
    const channel = await client.channels.fetch(cfg.logs.channelId).catch(() => null);
    if (!channel?.isTextBased()) return;
    const cat = CATEGORIES[category] || { name: category, icon: 'logs' };
    const body = [
      ui.text(`### ${e(cat.icon)} ${title}\n${[].concat(lines).filter(Boolean).join('\n')}`),
      image ? ui.gallery(image.name) : null,
      ui.sep(),
      ui.text(`-# ${e('logs')} ${cat.name} • <t:${Math.floor(Date.now() / 1000)}:f>`)
    ];
    await channel.send(ui.view(ui.container(body), { files: image ? [image] : [] }));
  } catch (err) {
    console.error('[Logs]', err.message);
  }
}

module.exports = { log, CATEGORIES };
