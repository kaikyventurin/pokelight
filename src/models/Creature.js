'use strict';
const { Schema, model } = require('mongoose');

const stat = { type: Number, default: 0 };
const StatBlock = { hp: stat, atk: stat, def: stat, spa: stat, spd: stat, spe: stat };

const CreatureSchema = new Schema({
  guildId: { type: String, required: true },
  ownerId: { type: String, required: true },
  originalOwnerId: { type: String, default: null },
  speciesId: { type: String, required: true },
  nickname: { type: String, default: null },
  level: { type: Number, default: 5 },
  xp: { type: Number, default: 0 },
  nature: { type: String, default: 'equilibrado' },
  gender: { type: String, default: 'N' },
  shiny: { type: Boolean, default: false },
  genes: StatBlock,
  training: StatBlock,
  hp: { type: Number, default: 1 },
  status: { type: String, default: null },
  moves: { type: [{ _id: false, id: String, pp: Number }], default: [] },
  pendingMoves: { type: [String], default: [] },
  location: { type: String, enum: ['party', 'box', 'daycare'], default: 'box' },
  slot: { type: Number, default: 0 },
  box: { type: Number, default: 0 },
  caughtWith: { type: String, default: 'capsula' },
  caughtZone: { type: String, default: null },
  caughtLevel: { type: Number, default: 5 },
  favorite: { type: Boolean, default: false },
  evolutionLock: { type: Boolean, default: false },
  isEgg: { type: Boolean, default: false },
  hatchAt: { type: Date, default: null },
  care: {
    hunger: { type: Number, default: 80 },
    energy: { type: Number, default: 100 },
    happiness: { type: Number, default: 70 },
    health: { type: Number, default: 100 },
    updatedAt: { type: Date, default: Date.now },
    sleepingUntil: { type: Date, default: null },
    lastPet: { type: Date, default: null },
    lastTrain: { type: Date, default: null },
    lastExpedition: { type: Date, default: null },
    lastBath: { type: Date, default: null },
    lastZone: { type: String, default: null }
  },
  record: { wins: { type: Number, default: 0 }, losses: { type: Number, default: 0 }, expeditions: { type: Number, default: 0 } }
}, { timestamps: true });
CreatureSchema.index({ guildId: 1, ownerId: 1, location: 1, slot: 1 });
CreatureSchema.index({ guildId: 1, speciesId: 1 });

module.exports = model('Creature', CreatureSchema);
