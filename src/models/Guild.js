'use strict';
const { Schema, model } = require('mongoose');

// Configuração por servidor (editável pelo /painel)
const GuildSchema = new Schema({
  guildId: { type: String, required: true, unique: true },
  adminRoleId: { type: String, default: null },
  spawn: {
    enabled: { type: Boolean, default: true },
    channels: { type: [{ id: String, zone: { type: String, default: 'auto' } }], default: [] },
    intervalMin: { type: Number, default: 6 },
    intervalMax: { type: Number, default: 15 },
    messagesPerSpawn: { type: Number, default: 40 },
    despawnMinutes: { type: Number, default: 10 },
    shinyRate: { type: Number, default: 512 },
    legendaries: { type: Boolean, default: true },
    legendaryMult: { type: Number, default: 1 },
    pingRoleId: { type: String, default: null }
  },
  logs: {
    channelId: { type: String, default: null },
    events: {
      type: Map, of: Boolean,
      default: () => ({ captura: true, aparicao: true, raro: true, batalha: true, arena: true, liga: true, troca: true, evolucao: true, ovo: true, loja: false, admin: true, conta: true, expedicao: false })
    }
  },
  economy: {
    startMoney: { type: Number, default: 3000 },
    moneyMult: { type: Number, default: 1 },
    xpMult: { type: Number, default: 1 },
    catchMult: { type: Number, default: 1 },
    dailyBase: { type: Number, default: 1500 },
    exploreCooldown: { type: Number, default: 45 },
    expeditionCooldown: { type: Number, default: 8 },
    trainCooldown: { type: Number, default: 60 },
    eggMinutes: { type: Number, default: 60 },
    hatchMult: { type: Number, default: 1 }
  },
  modules: {
    pvp: { type: Boolean, default: true },
    trade: { type: Boolean, default: true },
    breeding: { type: Boolean, default: true },
    explore: { type: Boolean, default: true },
    expedition: { type: Boolean, default: true },
    arena: { type: Boolean, default: true },
    league: { type: Boolean, default: true },
    shop: { type: Boolean, default: true },
    care: { type: Boolean, default: true },
    tower: { type: Boolean, default: true }
  },
  battle: {
    pvpTeamSize: { type: Number, default: 6 },
    pvpLevel: { type: Number, default: 50 },
    pvpNormalize: { type: Boolean, default: true }
  },
  art: { type: Map, of: String, default: () => ({}) },
  championRoleId: { type: String, default: null },
  stats: { spawns: { type: Number, default: 0 }, captures: { type: Number, default: 0 } }
}, { timestamps: true });

module.exports = model('Guild', GuildSchema);
