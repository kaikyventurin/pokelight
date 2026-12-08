'use strict';
const { Schema, model } = require('mongoose');

const Offer = { userId: String, creatureId: { type: String, default: null }, money: { type: Number, default: 0 }, confirmed: { type: Boolean, default: false } };
const TradeSchema = new Schema({
  guildId: { type: String, required: true },
  channelId: String,
  messageId: String,
  a: Offer,
  b: Offer,
  status: { type: String, enum: ['pending', 'open', 'done', 'cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 2 }
});

module.exports = model('Trade', TradeSchema);
