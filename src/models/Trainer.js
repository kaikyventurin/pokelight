'use strict';
const { Schema, model } = require('mongoose');

const TrainerSchema = new Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  name: { type: String, default: 'Treinador' },
  bio: { type: String, default: '' },
  look: {
    skin: { type: String, default: 'media' },
    hair: { type: String, default: 'curto' },
    hairColor: { type: String, default: 'castanho' },
    eyes: { type: String, default: 'castanho' },
    outfit: { type: String, default: 'aventureiro' },
    accessory: { type: String, default: 'nenhum' },
    theme: { type: String, default: 'meia_noite' },
    title: { type: String, default: 'novato' }
  },
  money: { type: Number, default: 0 },
  items: { type: Map, of: Number, default: () => ({}) },
  badges: { type: [String], default: [] },
  leagueWins: { type: Number, default: 0 },
  leagueProgress: { type: Number, default: 0 },
  hallOfFame: { type: [{ at: Date, team: [String] }], default: [] },
  codex: { seen: { type: [String], default: [] }, caught: { type: [String], default: [] } },
  starterId: { type: String, default: null },
  favoriteId: { type: String, default: null },
  stats: {
    captures: { type: Number, default: 0 }, battlesWon: { type: Number, default: 0 }, battlesLost: { type: Number, default: 0 },
    pvpWins: { type: Number, default: 0 }, pvpLosses: { type: Number, default: 0 }, eggsHatched: { type: Number, default: 0 },
    trades: { type: Number, default: 0 }, explorations: { type: Number, default: 0 }, expeditions: { type: Number, default: 0 },
    shinies: { type: Number, default: 0 }, cares: { type: Number, default: 0 }, evolutions: { type: Number, default: 0 },
    moneyEarned: { type: Number, default: 0 }, released: { type: Number, default: 0 }
  },
  daily: { last: { type: Date, default: null }, streak: { type: Number, default: 0 } },
  cooldowns: { explore: { type: Date, default: null } },
  daycare: { parents: { type: [String], default: [] }, since: { type: Date, default: null } },
  boxNames: { type: [String], default: [] },
  luckyCharm: { type: Boolean, default: false },
  codexRewards: { type: [Number], default: [] },
  // progresso do treinador: XP extra (missões e conquistas), conquistas coletadas e missões
  bonusXp: { type: Number, default: 0 },
  // Torre Primal: andar atual (próximo a enfrentar), recorde e tentativas
  tower: { floor: { type: Number, default: 1 }, best: { type: Number, default: 0 }, runs: { type: Number, default: 0 } },
  // Mercador Viajante: compras feitas no dia atual (por oferta)
  merchant: { day: { type: String, default: null }, bought: { type: Map, of: Number, default: () => ({}) } },
  achievements: { type: [String], default: [] },
  // Regiões: a atual, o progresso guardado das outras (ver services/regions.js) e uma viagem em andamento
  region: { type: String, default: 'r1' },
  regionSaves: { type: Schema.Types.Mixed, default: () => ({}) },
  regionMove: { type: Schema.Types.Mixed, default: null },
  missions: {
    day: { type: String, default: null }, daily: { type: [String], default: [] }, dailyBase: { type: Map, of: Number, default: () => ({}) }, dailyClaimed: { type: [String], default: [] },
    week: { type: String, default: null }, weekly: { type: String, default: null }, weeklyBase: { type: Map, of: Number, default: () => ({}) }, weeklyClaimed: { type: Boolean, default: false }
  }
}, { timestamps: true });
TrainerSchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = model('Trainer', TrainerSchema);
