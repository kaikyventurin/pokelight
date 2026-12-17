'use strict';
// Progresso do treinador: nível (calculado a partir de tudo o que ele já fez), conquistas em níveis e missões diárias e semanais.
// As missões guardam uma "foto" das estatísticas no início do dia/semana; o progresso é a diferença até agora.
const { ITEMS } = require('../data/items');
const { SPECIES } = require('../data/species');
const trainers = require('./trainers');

const MAX_LEVEL = 100;
const TOTAL_SPECIES = Object.keys(SPECIES).length;

// ── Nível do treinador ──
const XP_WEIGHTS = {
  captures: 25, battlesWon: 12, pvpWins: 30, eggsHatched: 30, trades: 20, explorations: 4,
  expeditions: 8, shinies: 120, cares: 2, evolutions: 40
};
const xpToReach = level => 40 * (level - 1) * level;

function totalXp(t) {
  const s = t.stats || {};
  let xp = 0;
  for (const [k, w] of Object.entries(XP_WEIGHTS)) xp += (s[k] || 0) * w;
  // insígnias e Ligas de todas as regiões (o nível não cai ao viajar)
  const R = require('./regions');
  xp += R.totalBadges(t) * 250 + R.totalLeagueWins(t) * 1500 + (t.codex?.caught?.length || 0) * 35;
  return Math.floor(xp + (t.bonusXp || 0));
}

function level(t) {
  const total = totalXp(t);
  let lv = 1;
  while (lv < MAX_LEVEL && total >= xpToReach(lv + 1)) lv++;
  if (lv >= MAX_LEVEL) return { level: MAX_LEVEL, total, into: 1, need: 1, pct: 1, max: true };
  const into = total - xpToReach(lv);
  const need = xpToReach(lv + 1) - xpToReach(lv);
  return { level: lv, total, into, need, pct: into / need, max: false };
}

// ── Conquistas ──
const TIER_NAMES = ['I', 'II', 'III', 'IV'];
const TIER_REWARD = [{ money: 500, xp: 150 }, { money: 2000, xp: 400 }, { money: 6000, xp: 900 }, { money: 15000, xp: 2000 }];
const stat = k => t => t.stats?.[k] || 0;

const ACHIEVEMENTS = [
  { id: 'cap', name: 'Colecionador', icon: 'capsula', value: stat('captures'), goals: [10, 50, 150, 500], text: n => `Capture ${n} primais` },
  { id: 'win', name: 'Combatente', icon: 'batalha', value: stat('battlesWon'), goals: [10, 100, 500, 1500], text: n => `Vença ${n} batalhas` },
  { id: 'pvp', name: 'Duelista', icon: 'trofeu', value: stat('pvpWins'), goals: [1, 10, 50], text: n => `Vença ${n} batalhas PvP` },
  { id: 'exp', name: 'Explorador', icon: 'explorar', value: stat('explorations'), goals: [25, 150, 500], text: n => `Explore ${n} vezes` },
  { id: 'expd', name: 'Expedicionário', icon: 'acampamento', value: stat('expeditions'), goals: [10, 75, 300], text: n => `Conclua ${n} expedições` },
  { id: 'care', name: 'Cuidador', icon: 'coracao', value: stat('cares'), goals: [50, 300, 1000], text: n => `Cuide dos primais ${n} vezes` },
  { id: 'egg', name: 'Criador', icon: 'ovo', value: stat('eggsHatched'), goals: [1, 15, 60], text: n => `Choque ${n} ovos` },
  { id: 'trade', name: 'Negociante', icon: 'troca', value: stat('trades'), goals: [1, 10, 50], text: n => `Faça ${n} trocas` },
  { id: 'shiny', name: 'Olho de Lince', icon: 'brilho', value: stat('shinies'), goals: [1, 5, 20], text: n => `Consiga ${n} primais brilhantes` },
  { id: 'evo', name: 'Metamorfose', icon: 'magia', value: stat('evolutions'), goals: [5, 30, 100], text: n => `Evolua ${n} primais` },
  { id: 'codex', name: 'Pesquisador', icon: 'codex', value: t => t.codex?.caught?.length || 0, goals: [10, 35, 80, TOTAL_SPECIES], text: n => `Registre ${n} espécies no Códex` },
  { id: 'badge', name: 'Conquistador', icon: 'insignia', value: t => require('./regions').totalBadges(t), goals: [1, 4, 8, 16], text: n => `Conquiste ${n} insígnias` },
  { id: 'tower', name: 'Alpinista', icon: 'castelo', value: t => Math.max(t.tower?.best || 0, ...Object.values(t.regionSaves || {}).map(s => s?.tower?.best || 0)), goals: [5, 15, 30, 50], text: n => `Chegue ao andar ${n} da Torre Primal` },
  { id: 'league', name: 'Lenda', icon: 'coroa', value: t => require('./regions').totalLeagueWins(t), goals: [1, 2, 5], text: n => `Vença a Liga ${n}× (qualquer região)` },
  { id: 'rich', name: 'Fortuna', icon: 'moedas', value: stat('moneyEarned'), goals: [10000, 100000, 1000000], text: n => `Ganhe ${n.toLocaleString('pt-BR')} moedas` }
];

function achievements(t) {
  const claimed = new Set(t.achievements || []);
  return ACHIEVEMENTS.map(a => {
    const value = a.value(t);
    const reached = a.goals.filter(g => value >= g).length;
    const got = a.goals.filter((_, n) => claimed.has(`${a.id}_${n + 1}`)).length;
    const next = a.goals[reached] ?? null;
    const prev = reached ? a.goals[reached - 1] : 0;
    return {
      ...a, value, reached, claimed: got, tiers: a.goals.length, next,
      complete: reached === a.goals.length,
      pct: next == null ? 1 : Math.max(0, (value - prev) / (next - prev)),
      claimable: reached - got,
      label: next == null ? `${a.text(a.goals[a.goals.length - 1])} (completa)` : a.text(next)
    };
  });
}

function achievementTotals(t) {
  const list = achievements(t);
  return {
    done: list.reduce((n, a) => n + a.reached, 0),
    total: list.reduce((n, a) => n + a.tiers, 0),
    claimable: list.reduce((n, a) => n + a.claimable, 0)
  };
}

// ── Missões ──
const DAILY = [
  { id: 'cap', stat: 'captures', goal: 3, icon: 'capsula', text: 'Capture 3 primais', reward: { money: 700, xp: 120, items: [['super_capsula', 2]] } },
  { id: 'win', stat: 'battlesWon', goal: 5, icon: 'batalha', text: 'Vença 5 batalhas', reward: { money: 800, xp: 130, items: [['super_pocao', 2]] } },
  { id: 'exp', stat: 'explorations', goal: 6, mod: 'explore', icon: 'explorar', text: 'Explore 6 vezes', reward: { money: 500, xp: 100, items: [['baga_doce', 3]] } },
  { id: 'expd', stat: 'expeditions', goal: 3, mod: 'expedition', icon: 'acampamento', text: 'Conclua 3 expedições', reward: { money: 600, xp: 110, items: [['pao_mel', 2]] } },
  { id: 'care', stat: 'cares', goal: 8, mod: 'care', icon: 'coracao', text: 'Cuide dos primais 8 vezes', reward: { money: 450, xp: 90, items: [['ensopado', 1]] } },
  { id: 'money', stat: 'moneyEarned', goal: 3000, icon: 'moedas', text: 'Ganhe 3.000 moedas', reward: { money: 500, xp: 120, items: [['ultra_capsula', 1]] } },
  { id: 'evo', stat: 'evolutions', goal: 1, icon: 'magia', text: 'Evolua 1 primal', reward: { money: 900, xp: 160, items: [['doce_estelar', 1]] } },
  { id: 'egg', stat: 'eggsHatched', goal: 1, mod: 'breeding', icon: 'ovo', text: 'Choque 1 ovo', reward: { money: 800, xp: 150, items: [['cafe_forte', 1]] } }
];
const WEEKLY_REWARD = { money: 6000, xp: 900, items: [['ultra_capsula', 3], ['doce_estelar', 1]] };
const WEEKLY = [
  { id: 'wcap', stat: 'captures', goal: 20, icon: 'capsula', text: 'Capture 20 primais' },
  { id: 'wwin', stat: 'battlesWon', goal: 35, icon: 'batalha', text: 'Vença 35 batalhas' },
  { id: 'wexp', stat: 'explorations', goal: 40, mod: 'explore', icon: 'explorar', text: 'Explore 40 vezes' },
  { id: 'wexpd', stat: 'expeditions', goal: 20, mod: 'expedition', icon: 'acampamento', text: 'Conclua 20 expedições' },
  { id: 'wcare', stat: 'cares', goal: 60, mod: 'care', icon: 'coracao', text: 'Cuide dos primais 60 vezes' },
  { id: 'wmoney', stat: 'moneyEarned', goal: 30000, icon: 'moedas', text: 'Ganhe 30.000 moedas' }
].map(m => ({ ...m, reward: WEEKLY_REWARD }));
const DAILY_COUNT = 3;

// Dias e semanas no horário de Brasília (UTC-3)
const OFFSET = 3 * 3600_000;
const DAY = 86_400_000;
const localNow = (now = Date.now()) => new Date(now - OFFSET);
const dayKey = (now = Date.now()) => localNow(now).toISOString().slice(0, 10);
function weekStart(now = Date.now()) {
  const d = localNow(now);
  const back = (d.getUTCDay() + 6) % 7; // segunda-feira
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back);
}
const weekKey = (now = Date.now()) => new Date(weekStart(now)).toISOString().slice(0, 10);
const dayEndsAt = (now = Date.now()) => { const d = localNow(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) + OFFSET; };
const weekEndsAt = (now = Date.now()) => weekStart(now) + 7 * DAY + OFFSET;

function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
function pick(pool, n, seed) {
  const rnd = seeded(seed);
  const list = [...pool];
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list.slice(0, n);
}
const enabled = (cfg, m) => !m.mod || cfg?.modules?.[m.mod] !== false;
const snapshot = t => Object.fromEntries(Object.keys(XP_WEIGHTS).concat('moneyEarned').map(k => [k, t.stats?.[k] || 0]));

// Sorteia novas missões quando o dia ou a semana mudam. Devolve true se mudou algo.
function roll(t, cfg, now = Date.now()) {
  if (!t.missions) t.missions = {};
  let changed = false;
  const day = dayKey(now);
  if (t.missions.day !== day) {
    t.missions.day = day;
    t.missions.daily = pick(DAILY.filter(m => enabled(cfg, m)), DAILY_COUNT, `${t.userId}:${day}`).map(m => m.id);
    t.missions.dailyBase = snapshot(t);
    t.missions.dailyClaimed = [];
    changed = true;
  }
  const week = weekKey(now);
  if (t.missions.week !== week) {
    t.missions.week = week;
    t.missions.weekly = pick(WEEKLY.filter(m => enabled(cfg, m)), 1, `${t.userId}:w:${week}`)[0].id;
    t.missions.weeklyBase = snapshot(t);
    t.missions.weeklyClaimed = false;
    changed = true;
  }
  return changed;
}
const needsRoll = (t, now = Date.now()) => t.missions?.day !== dayKey(now) || t.missions?.week !== weekKey(now);

const baseOf = (base, k) => (base?.get ? base.get(k) : base?.[k]) || 0;
function progressOf(t, def, base) {
  const value = Math.max(0, (t.stats?.[def.stat] || 0) - baseOf(base, def.stat));
  return { value: Math.min(value, def.goal), done: value >= def.goal };
}

function missions(t, now = Date.now()) {
  const m = t.missions || {};
  const claimed = new Set(m.dailyClaimed || []);
  const daily = (m.daily || []).map(id => DAILY.find(d => d.id === id)).filter(Boolean)
    .map(def => ({ ...def, kind: 'daily', ...progressOf(t, def, m.dailyBase), claimed: claimed.has(def.id) }));
  const wdef = WEEKLY.find(w => w.id === m.weekly);
  const weekly = wdef ? { ...wdef, kind: 'weekly', ...progressOf(t, wdef, m.weeklyBase), claimed: !!m.weeklyClaimed } : null;
  const all = weekly ? [...daily, weekly] : daily;
  return { daily, weekly, claimable: all.filter(x => x.done && !x.claimed).length, dayEndsAt: dayEndsAt(now), weekEndsAt: weekEndsAt(now) };
}

// ── Recompensas ──
function grant(t, reward, into) {
  if (reward.money) trainers.addMoney(t, reward.money);
  t.bonusXp = (t.bonusXp || 0) + (reward.xp || 0);
  for (const [id, q] of reward.items || []) trainers.addItem(t, id, q);
  into.money += reward.money || 0;
  into.xp += reward.xp || 0;
  for (const [id, q] of reward.items || []) into.items[id] = (into.items[id] || 0) + q;
}

function claimAchievements(t) {
  const before = level(t).level;
  const out = { count: 0, money: 0, xp: 0, items: {}, names: [] };
  for (const a of achievements(t)) {
    for (let n = 1; n <= a.reached; n++) {
      const key = `${a.id}_${n}`;
      if (t.achievements.includes(key)) continue;
      t.achievements.push(key);
      grant(t, TIER_REWARD[n - 1], out);
      out.count++;
      out.names.push(`${a.name} ${TIER_NAMES[n - 1]}`);
    }
  }
  out.levelBefore = before; out.levelAfter = level(t).level;
  return out;
}

function claimMissions(t) {
  const before = level(t).level;
  const out = { count: 0, money: 0, xp: 0, items: {}, names: [] };
  const state = missions(t);
  for (const d of state.daily) {
    if (!d.done || d.claimed) continue;
    t.missions.dailyClaimed.push(d.id);
    grant(t, d.reward, out); out.count++; out.names.push(d.text);
  }
  if (state.weekly?.done && !state.weekly.claimed) {
    t.missions.weeklyClaimed = true;
    grant(t, state.weekly.reward, out); out.count++; out.names.push(state.weekly.text);
  }
  out.levelBefore = before; out.levelAfter = level(t).level;
  return out;
}

const rewardText = r => [r.money ? `${r.money.toLocaleString('pt-BR')} moedas` : null, r.xp ? `${r.xp} XP` : null, ...(r.items || []).map(([id, q]) => `${q}× ${ITEMS[id].name}`)].filter(Boolean).join(', ');
const tierReward = n => TIER_REWARD[n - 1];

module.exports = {
  MAX_LEVEL, xpToReach, totalXp, level,
  ACHIEVEMENTS, TIER_NAMES, achievements, achievementTotals, claimAchievements, tierReward,
  DAILY, WEEKLY, roll, needsRoll, missions, claimMissions, rewardText, dayKey, weekKey
};
