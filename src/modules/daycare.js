'use strict';
// Criadouro (pela central do /jogar) — deixe dois primais compatíveis juntos para conseguir ovos; acompanhe e choque os ovos.
const Creature = require('../models/Creature');
const { SPECIES } = require('../data/species');
const { STAT_KEYS } = require('../data/world');
const { randomGenes } = require('../engine/generate');
const scenes = require('../render/scenes');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { ts, duration } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const creatures = require('../services/creatures');
const progress = require('../services/progress');
const battles = require('../services/battles');
const { log } = require('../services/logger');
const { menuBtn, creatureOptions } = require('./common');

function compatibility(a, b) {
  if (!a || !b) return { ok: null, why: 'Deixe dois primais no criadouro.' };
  const sa = SPECIES[a.speciesId]; const sb = SPECIES[b.speciesId];
  if (sa.egg === 'indef' || sb.egg === 'indef') return { ok: false, why: 'Lendários e míticos não procriam.' };
  if (sa.egg !== sb.egg) return { ok: false, why: `Grupos de ovo diferentes (${sa.egg} e ${sb.egg}).` };
  const genders = [a.gender, b.gender].sort().join('');
  if (genders !== 'FM') return { ok: false, why: 'É preciso um macho e uma fêmea.' };
  return { ok: true, why: `Grupo de ovo **${sa.egg}** em comum.` };
}

async function state(i, t) {
  const ids = t.daycare.parents || [];
  const parents = ids.length ? await Creature.find({ _id: { $in: ids }, guildId: i.guildId, ownerId: i.user.id, location: 'daycare' }) : [];
  // limpa referências quebradas
  if (parents.length !== ids.length) { t.daycare.parents = parents.map(p => String(p._id)); if (parents.length < 2) t.daycare.since = null; await t.save(); }
  return parents;
}

function eggTiming(t, cfg, compat) {
  if (!compat.ok || !t.daycare.since) return { ready: false, at: null };
  const at = new Date(t.daycare.since).getTime() + cfg.economy.eggMinutes * 60_000;
  return { ready: Date.now() >= at, at };
}

async function home(i, notice, files = []) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  if (!cfg.modules.breeding) throw new UserError('O criadouro está desativado neste servidor.', { icon: 'cadeado' });
  const uid = i.user.id;
  const parents = await state(i, t);
  const compat = compatibility(parents[0], parents[1]);
  if (compat.ok && !t.daycare.since) { t.daycare.since = new Date(); await t.save(); }
  const timing = eggTiming(t, cfg, compat);
  const eggs = await Creature.find({ guildId: i.guildId, ownerId: uid, isEgg: true }).sort({ hatchAt: 1 });
  const readyEggs = eggs.filter(c => new Date(c.hatchAt) <= new Date());
  const img = await scenes.daycareCard(parents.map(c => c.toObject()), { eggReady: timing.ready, compatible: compat.ok, arts: artMap(cfg) });
  const lines = [
    compat.ok ? `${e('coracao')} ${compat.why} ${timing.ready ? '**Um ovo está esperando por você!**' : `Próximo ovo ${ts(timing.at)}.`}` : `${e('info')} ${compat.why}`,
    eggs.length ? `### ${e('ovo')} Seus ovos (${eggs.length})\n${eggs.slice(0, 10).map(c => `${e('ovo')} Ovo${c.location === 'box' ? ' (caixa)' : ''} — ${new Date(c.hatchAt) <= new Date() ? '**pronto para chocar!**' : `choca ${ts(c.hatchAt)}`}`).join('\n')}` : null
  ].filter(Boolean);
  const candidates = parents.length < 2
    ? (await Creature.find({ guildId: i.guildId, ownerId: uid, isEgg: false, location: { $in: ['party', 'box'] } }).sort({ location: -1, level: -1 }).limit(25))
    : [];
  return ui.send(i, ui.view(ui.container(
    ui.header('ovo', 'Criadouro Primal', `Ovos a cada ${duration(cfg.economy.eggMinutes * 60_000)} com um casal compatível`),
    notice ? ui.text(notice) : null,
    ui.gallery('criadouro.png'),
    ...files.map(f => ui.gallery(f.name)),
    ui.text(lines.join('\n')),
    ui.sep(),
    candidates.length ? ui.select(`d:add:${uid}`, 'Deixar um primal no criadouro', creatureOptions(candidates)) : null,
    parents.length ? ui.select(`d:rem:${uid}`, 'Retirar um primal do criadouro', creatureOptions(parents)) : null,
    ui.row(
      ui.btn(`d:collect:${uid}`, 'Pegar ovo', { style: 'success', icon: 'ovo', disabled: !timing.ready }),
      ui.btn(`d:hatch:${uid}`, readyEggs.length ? `Chocar (${readyEggs.length})` : 'Chocar ovos', { style: 'primary', icon: 'brilho', disabled: !readyEggs.length }),
      ui.btn(`d:home:${uid}`, 'Atualizar', { icon: 'atualizar' }),
      menuBtn(uid)
    )
  ), { files: [ui.file(img, 'criadouro.png'), ...files] }));
}

async function add(i) {
  const t = await trainers.requireTrainer(i);
  const parents = await state(i, t);
  if (parents.length >= 2) throw new UserError('O criadouro já tem dois primais.', { icon: 'ovo' });
  const c = await creatures.getOwned(i, i.values[0]);
  if (c.isEgg) throw new UserError('Ovos não podem ficar no criadouro.');
  const active = await battles.activeBattleOf(i.guildId, i.user.id);
  if (active) throw new UserError('Termine sua batalha antes de mexer no criadouro.', { icon: 'batalha' });
  if (c.location === 'party') {
    const party = await creatures.party(i.guildId, i.user.id);
    if (party.filter(x => !x.isEgg && String(x._id) !== String(c._id)).length < 1) throw new UserError('Sua equipe precisa ter pelo menos um primal.', { icon: 'grupo' });
  }
  c.location = 'daycare'; c.slot = 0;
  await c.save();
  t.daycare.parents = [...parents.map(p => String(p._id)), String(c._id)];
  t.daycare.since = null;
  await t.save();
  await creatures.normalizeSlots(i.guildId, i.user.id);
  return home(i, `${e('sim')} **${creatures.nameOf(c)}** está no criadouro.`);
}

async function remove(i) {
  const t = await trainers.requireTrainer(i);
  const c = await creatures.getOwned(i, i.values[0]);
  if (c.location !== 'daycare') throw new UserError('Esse primal não está no criadouro.');
  const party = await creatures.party(i.guildId, i.user.id);
  const toParty = party.length < creatures.PARTY_MAX;
  c.location = toParty ? 'party' : 'box'; c.slot = toParty ? party.length : 0;
  await c.save();
  t.daycare.parents = t.daycare.parents.filter(x => x !== String(c._id));
  t.daycare.since = null;
  await t.save();
  return home(i, `${e('sim')} **${creatures.nameOf(c)}** voltou para a ${toParty ? 'equipe' : 'caixa'}.`);
}

async function collect(i, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const parents = await state(i, t);
  const compat = compatibility(parents[0], parents[1]);
  if (!eggTiming(t, cfg, compat).ready) throw new UserError('Ainda não há ovo para pegar.', { icon: 'ovo' });
  const mother = parents.find(p => p.gender === 'F') || parents[0];
  // herança: 3 genes vêm dos pais, o resto é aleatório
  const fresh = randomGenes();
  const inherited = [...STAT_KEYS].sort(() => Math.random() - 0.5).slice(0, 3);
  const genes = Object.fromEntries(STAT_KEYS.map(k => [k, inherited.includes(k) ? parents[Math.floor(Math.random() * 2)].genes[k] : fresh[k]]));
  const data = progress.eggData(mother.speciesId, { genes, shinyRate: cfg.spawn.shinyRate, hatchMult: cfg.economy.hatchMult });
  const egg = await creatures.give(i.guildId, i.user.id, data, { caughtWith: 'capsula', zone: null });
  t.daycare.since = new Date();
  await t.save();
  log(client, i.guildId, 'ovo', 'Ovo encontrado', [`${e('ovo')} <@${i.user.id}> pegou um ovo no criadouro.`]);
  return home(i, `${e('ovo')} Você pegou o ovo! Ele foi para a ${egg.location === 'party' ? 'equipe' : 'caixa'} e choca ${ts(egg.hatchAt)}.`);
}

async function hatch(i, client) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const born = await progress.hatchReady(i.guildId, i.user.id, t, cfg);
  if (!born.length) throw new UserError('Nenhum ovo está pronto para chocar ainda.', { icon: 'ovo' });
  const files = [];
  for (const c of born.slice(0, 3)) {
    files.push(ui.file(await cards.messageCard('O OVO CHOCOU!', [`Nasceu um ${SPECIES[c.speciesId].name}!`, `Nível ${c.level}${c.shiny ? ' • BRILHANTE!' : ''}`, `${c.gender === 'F' ? 'Fêmea' : c.gender === 'M' ? 'Macho' : 'Sem gênero'}`], { speciesId: c.speciesId, shiny: c.shiny, art: artMap(cfg)[c.speciesId] }), `ovo-${c._id}.png`));
    log(client, i.guildId, 'ovo', 'Ovo chocou', [`<@${i.user.id}>: nasceu **${SPECIES[c.speciesId].name}**${c.shiny ? ` ${e('brilho')} brilhante!` : ''}`]);
  }
  return home(i, `${e('brilho')} ${born.map(c => `Nasceu **${SPECIES[c.speciesId].name}**${c.shiny ? ' **brilhante**' : ''}!`).join(' ')}`, files);
}

async function component(i, { action }, client) {
  switch (action) {
    case 'home': return home(i);
    case 'add': return add(i);
    case 'rem': return remove(i);
    case 'collect': return collect(i, client);
    case 'hatch': return hatch(i, client);
  }
}

module.exports = { ns: 'd', component, compatibility };
