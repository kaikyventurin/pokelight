'use strict';
const Guild = require('../models/Guild');

const cache = new Map();
const TTL = 60_000;

async function getConfig(guildId) {
  const hit = cache.get(guildId);
  if (hit && Date.now() - hit.at < TTL) return hit.doc;
  let doc = await Guild.findOne({ guildId });
  if (!doc) doc = await Guild.create({ guildId });
  cache.set(guildId, { doc, at: Date.now() });
  return doc;
}

async function saveConfig(doc) {
  await doc.save();
  cache.set(doc.guildId, { doc, at: Date.now() });
  return doc;
}

const invalidate = guildId => cache.delete(guildId);
const artMap = cfg => Object.fromEntries(cfg?.art ? [...cfg.art.entries()] : []);

module.exports = { getConfig, saveConfig, invalidate, artMap };
