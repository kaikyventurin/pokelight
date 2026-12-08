'use strict';
const { Schema, model } = require('mongoose');

// Aparição selvagem num canal do servidor
const SpawnSchema = new Schema({
  guildId: { type: String, required: true, index: true },
  channelId: { type: String, required: true },
  messageId: { type: String, default: null },
  zone: { type: String, default: 'campos' },
  creature: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: ['active', 'captured', 'fled', 'defeated'], default: 'active', index: true },
  lockedBy: { type: String, default: null },
  lockedUntil: { type: Date, default: null },
  expiresAt: { type: Date, required: true },
  resolvedBy: { type: String, default: null },
  attempts: { type: [String], default: [] },
  private: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 3 }
});

module.exports = model('Spawn', SpawnSchema);
