'use strict';
// Torre Primal (Central → Torre): andares com treinadores cada vez mais fortes. Vencer sobe um andar;
// perder recomeça do primeiro. Novos recordes dão prêmios, e a cada 10 andares há um Guardião.
const Trainer = require('../models/Trainer');
const { SPECIES, LEGEND } = require('../data/species');
const { REGIONS, NPC_NAMES, NPC_CLASSES } = require('../data/world');
const ZONES = REGIONS.r1.zones; // cenário dos andares (a Torre é igual em todas as regiões)
const { ITEMS } = require('../data/items');
const { generateCreature, pick } = require('../engine/generate');
const scenes = require('../render/scenes');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const battles = require('../services/battles');
const { menuBtn } = require('./common');

// nível mínimo coerente de cada espécie (formas evoluídas não aparecem em nível baixo)
const MIN_LEVEL = (() => {
  const min = Object.fromEntries(Object.keys(SPECIES).map(id => [id, 1]));
  for (let pass = 0; pass < 4; pass++) {
    for (const sp of Object.values(SPECIES)) {
      if (!sp.evo?.to || !min[sp.evo.to]) continue;
      const need = sp.evo.level ? sp.evo.level : min[sp.id] + 15;
      min[sp.evo.to] = Math.max(min[sp.evo.to], need, min[sp.id]);
    }
  }
  return min;
})();
const POOL = Object.values(SPECIES).filter(sp => !LEGEND.includes(sp.rarity)).map(sp => sp.id);

const isBoss = f => f % 10 === 0;
const floorLevel = f => Math.min(120, 3 + f * 3 + (isBoss(f) ? 3 : 0));
const floorSize = f => Math.min(6, 1 + Math.floor((f - 1) / 3) + (isBoss(f) ? 1 : 0));
const floorZone = f => ZONES[Math.min(ZONES.length - 1, Math.floor(f / 4))].id;

// prêmio por bater um novo recorde
function recordReward(f) {
  if (isBoss(f)) return { money: 2000 * (f / 10), xp: 15 * f, items: [['ultra_capsula', 2], ['fruto_ancestral', 1]] };
  if (f % 5 === 0) return { money: 800, xp: 15 * f, items: [['super_capsula', 3], ['doce_estelar', 1]] };
  return { money: 0, xp: 15 * f, items: [] };
}
const rewardText = r => [r.money ? `${fmt(r.money)} moedas` : null, r.xp ? `${fmt(r.xp)} XP de treinador` : null, ...r.items.map(([id, q]) => `${q}× ${ITEMS[id].name}`)].filter(Boolean).join(', ');
const nextMilestone = f => { let n = f; while (n % 5 !== 0) n++; return n; };

function floorTeam(f) {
  const lvl = floorLevel(f);
  const quality = Math.min(28, 8 + Math.floor(f / 2));
  const options = POOL.filter(id => MIN_LEVEL[id] <= lvl && (lvl < 30 || MIN_LEVEL[id] > 1 || !SPECIES[id].evo));
  const list = options.length ? options : POOL;
  return Array.from({ length: floorSize(f) }, () => {
    const sid = pick(list);
    const genes = Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, quality + Math.floor(Math.random() * (32 - quality))]));
    const c = generateCreature(sid, lvl, { shinyRate: 4096, genes });
    return { ...c, training: Object.fromEntries(Object.keys(genes).map(k => [k, Math.min(85, Math.floor(f * 2))])) };
  });
}

async function requireOn(i) {
  const cfg = await getConfig(i.guildId);
  if (cfg.modules.tower === false) throw new UserError('A Torre Primal está desativada neste servidor.', { icon: 'cadeado' });
  return cfg;
}

async function home(i, notice) {
  const t = await trainers.requireTrainer(i);
  await requireOn(i);
  const uid = i.user.id;
  const f = t.tower?.floor || 1;
  const best = t.tower?.best || 0;
  const milestone = nextMilestone(Math.max(f, best + 1));
  const img = await scenes.towerCard({ floor: f, best, level: floorLevel(f), size: floorSize(f), boss: isBoss(f) });
  return ui.send(i, ui.view(ui.container(
    ui.hero('castelo', 'Torre Primal', `Andar ${f}${isBoss(f) ? ' • Guardião' : ''} • Recorde: andar ${best}`),
    notice ? ui.text(notice) : null,
    ui.gallery('torre.png'),
    ui.fields([
      ['batalha', 'Próximo desafio', `${isBoss(f) ? `**Guardião do Andar ${f}**` : `treinador do andar ${f}`}`],
      ['nivel', 'Oponentes', `${floorSize(f)} primal(is) no **nível ${floorLevel(f)}**`],
      ['premio', `Prêmio do andar ${milestone}`, rewardText(recordReward(milestone))],
      ['trofeu', 'Tentativas', `${fmt(t.tower?.runs || 0)} escaladas encerradas`]
    ]),
    ui.text('-# Vencer sobe um andar. Uma derrota (ou desistência) faz a escalada recomeçar do andar 1, mas o recorde fica. Você pode curar a equipe entre os andares.'),
    ui.sep(),
    ui.row(
      ui.btn(`tw:fight:${uid}`, `Subir para o andar ${f}`, { style: 'danger', icon: 'escada' }),
      ui.btn(`m:center:${uid}`, 'Centro de Cura', { icon: 'cura' }),
      ui.btn(`tw:rank:${uid}`, 'Recordes', { icon: 'trofeu' }),
      menuBtn(uid)
    )
  ), { files: [ui.file(img, 'torre.png')] }));
}

async function fight(i) {
  const t = await trainers.requireTrainer(i);
  await requireOn(i);
  await battles.ensureFree(i);
  const f = t.tower?.floor || 1;
  const boss = isBoss(f);
  const npc = {
    name: boss ? `Guardião do Andar ${f}` : `${pick(NPC_CLASSES)} ${pick(NPC_NAMES)}`,
    title: `Torre Primal • Andar ${f}`,
    team: floorTeam(f),
    money: 0,
    items: { super_pocao: f >= 8 ? 1 : 0, hiper_pocao: f >= 20 ? 1 : 0 }
  };
  npc.money = Math.floor(npc.team.reduce((a, c) => a + c.level, 0) * 22);
  const doc = await battles.startNpc(i, { npc, zone: floorZone(f), context: { towerFloor: f } });
  doc.state.log.unshift(`{castelo} **Torre Primal — andar ${f}**${boss ? ': o Guardião bloqueia a passagem!' : ''}`);
  return battles.present(i, doc);
}

// chamado pelo fim da batalha (services/battles)
function onFinish(t, floor, won) {
  if (!t.tower) t.tower = { floor: 1, best: 0, runs: 0 };
  const lines = [];
  let reward = null;
  if (won) {
    t.tower.floor = floor + 1;
    if (floor > (t.tower.best || 0)) {
      t.tower.best = floor;
      reward = recordReward(floor);
      if (reward.money) trainers.addMoney(t, reward.money);
      for (const [id, q] of reward.items) trainers.addItem(t, id, q);
      t.bonusXp = (t.bonusXp || 0) + reward.xp;
      lines.push(`{escada} **Novo recorde na Torre: andar ${floor}!** Prêmio: ${rewardText(reward)}.`);
    } else lines.push(`{escada} Andar **${floor}** vencido! Próximo: andar **${floor + 1}**.`);
  } else {
    t.tower.runs = (t.tower.runs || 0) + 1;
    t.tower.floor = 1;
    lines.push(`{castelo} A escalada terminou no andar **${floor}**. A Torre recomeça do andar 1 (recorde: **${t.tower.best || 0}**).`);
  }
  if (t.markModified) t.markModified('tower');
  return { lines, reward };
}

async function rank(i) {
  const top = await Trainer.find({ guildId: i.guildId, 'tower.best': { $gt: 0 } }).sort({ 'tower.best': -1 }).limit(10).lean();
  const uid = i.user.id;
  const medals = ['coroa', 'trofeu', 'insignia'];
  return ui.send(i, ui.view(ui.container(
    ui.hero('trofeu', 'Recordes da Torre', 'Os andares mais altos deste servidor'),
    ui.sep(),
    ui.text(top.map((t, n) => `${n < 3 ? e(medals[n]) : `\`${n + 1}.\``} <@${t.userId}> — andar **${t.tower.best}**${t.tower.floor > 1 ? ` • escalando agora (andar ${t.tower.floor})` : ''}`).join('\n') || 'Ninguém subiu a Torre ainda.'),
    ...ui.footer(ui.btn(`tw:home:${uid}`, 'Torre', { style: 'primary', icon: 'castelo' }), menuBtn(uid))
  )));
}

async function component(i, { action }) {
  switch (action) {
    case 'home': return home(i);
    case 'fight': return fight(i);
    case 'rank': return rank(i);
  }
}

module.exports = { ns: 'tw', component, onFinish, floorLevel, floorSize, floorTeam, isBoss, MIN_LEVEL };
