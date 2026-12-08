'use strict';
const { Schema, model } = require('mongoose');

// Estado persistido das batalhas (sobrevive a reinícios/deploys)
const BattleSchema = new Schema({
  _id: { type: String },
  guildId: { type: String, required: true },
  kind: { type: String, required: true },
  users: { type: [String], index: true },
  channelId: { type: String, default: null },
  messageId: { type: String, default: null },
  context: { type: Schema.Types.Mixed, default: {} },
  state: { type: Schema.Types.Mixed, required: true },
  active: { type: Boolean, default: true, index: true },
  updatedAt: { type: Date, default: Date.now, expires: 60 * 60 * 6 }
}, { minimize: false });

module.exports = model('Battle', BattleSchema);
