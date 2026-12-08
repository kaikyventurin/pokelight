'use strict';
// Migrações de dados salvos que rodam ao ligar o bot. Idempotentes: só mexem no que ainda precisa mudar.
const Creature = require('../models/Creature');
const Trainer = require('../models/Trainer');
const Spawn = require('../models/Spawn');
const Battle = require('../models/Battle');
const { SPECIES } = require('../data/species');
const { REMOVED } = require('../data/removed');

const fix = id => (SPECIES[id] ? id : REMOVED[id] && SPECIES[REMOVED[id]] ? REMOVED[id] : id);

async function migrateRemovedSpecies() {
  const old = Object.keys(REMOVED).filter(id => !SPECIES[id]);
  if (!old.length) return;
  let creatures = 0;
  for (const id of old) {
    const r = await Creature.updateMany({ speciesId: id }, { $set: { speciesId: REMOVED[id] } });
    creatures += r.modifiedCount || 0;
    await Spawn.updateMany({ 'creature.speciesId': id }, { $set: { 'creature.speciesId': REMOVED[id] } });
  }

  let trainers = 0;
  const list = await Trainer.find({ $or: [{ 'codex.seen': { $in: old } }, { 'codex.caught': { $in: old } }] }, { codex: 1 });
  for (const t of list) {
    const seen = [...new Set((t.codex?.seen || []).map(fix))];
    const caught = [...new Set((t.codex?.caught || []).map(fix))];
    await Trainer.updateOne({ _id: t._id }, { $set: { 'codex.seen': seen, 'codex.caught': caught } });
    trainers++;
  }

  // batalhas em andamento com espécies que não existem mais são encerradas (o estado não seria reconstruído)
  const oldSet = new Set(old);
  const battles = await Battle.find({ active: true }, { state: 1 }).lean();
  const stale = battles.filter(b => (JSON.stringify(b.state).match(/"speciesId":"([^"]+)"/g) || []).some(m => oldSet.has(m.slice(13, -1))));
  if (stale.length) await Battle.updateMany({ _id: { $in: stale.map(b => b._id) } }, { $set: { active: false } });

  if (creatures || trainers || stale.length) console.log(`[Primalis] Migração do Códex: ${creatures} primais, ${trainers} treinadores e ${stale.length} batalhas atualizados.`);
}

async function runMigrations() {
  try { await migrateRemovedSpecies(); } catch (err) { console.error('[Primalis] Falha na migração de espécies:', err); }
}

module.exports = { runMigrations, migrateRemovedSpecies };
