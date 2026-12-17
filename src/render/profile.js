'use strict';
// Imagens do perfil (resumo, conquistas, missões) e do /ping. Roxo + branco, com dourado nos destaques.
const C = require('./canvas');
const { THEME } = require('./theme');
const { SPECIES } = require('../data/species');
const { regionOf } = require('../data/world');
const { THEMES, TITLES } = require('../data/cosmetics');
const { calcStats } = require('../engine/stats');
const { ICONS, strip } = require('../util/emojis');
const { drawTrainer } = require('./cards');

const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const nameOf = c => c.nickname || SPECIES[c.speciesId].name;
const themeOf = t => THEMES.find(x => x.id === t.look?.theme) || THEMES[0];

// Medalhão de nível com anel dourado
function levelBadge(ctx, cx, cy, r, lv) {
  ctx.save();
  ctx.shadowColor = 'rgba(250,204,21,0.55)'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, THEME.purple); g.addColorStop(1, THEME.purpleDark);
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.strokeStyle = THEME.gold; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 6, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(253,230,138,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  C.text(ctx, 'NV', cx, cy - r * 0.22, { size: Math.round(r * 0.34), weight: 900, align: 'center', color: THEME.goldSoft, family: THEME.fontTitle });
  C.text(ctx, String(lv), cx, cy + r * 0.48, { size: Math.round(r * (lv >= 100 ? 0.62 : 0.78)), weight: 900, align: 'center', color: '#fff', family: THEME.fontTitle });
}

// Caixa de estatística: ícone, rótulo e valor
async function statCell(ctx, x, y, icon, label, value, { gold = false, accent = THEME.purpleSoft } = {}) {
  await C.drawIcon(ctx, icon, x, y - 4, 22, gold ? THEME.gold : accent);
  C.text(ctx, label.toUpperCase(), x + 30, y + 8, { size: 11, weight: 900, color: THEME.muted, family: THEME.fontTitle });
  C.text(ctx, value, x + 30, y + 32, { size: 18, weight: 900, max: 108, color: gold ? THEME.goldSoft : THEME.text });
}

// ── Resumo do perfil ──
async function profileCard(t, { party = [], arts = {}, lv, totalCreatures = 0, achievements, missions } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 640);
  const theme = themeOf(t);
  C.background(ctx, W, H, theme.colors);
  C.frame(ctx, W, H, 'PERFIL DE TREINADOR');

  // avatar
  C.panel(ctx, 34, 86, 300, 530, { glow: true });
  const rg = ctx.createRadialGradient(184, 270, 10, 184, 270, 170);
  rg.addColorStop(0, 'rgba(196,181,253,0.35)'); rg.addColorStop(1, 'rgba(196,181,253,0)');
  ctx.fillStyle = rg; ctx.fillRect(40, 110, 290, 330);
  drawTrainer(ctx, 184, 280, 1.1, t.look || {});
  levelBadge(ctx, 84, 140, 38, lv.level);
  C.text(ctx, strip(t.name), 184, 476, { size: 24, family: THEME.fontTitle, align: 'center', max: 270 });
  const ttl = TITLES.find(x => x.id === t.look?.title) || TITLES[0];
  C.text(ctx, ttl.name, 184, 502, { size: 15, weight: 800, align: 'center', color: theme.accent });
  C.text(ctx, lv.max ? 'NÍVEL MÁXIMO' : `XP ${fmt(lv.into)} / ${fmt(lv.need)}`, 184, 532, { size: 12, weight: 900, align: 'center', color: THEME.muted, family: THEME.fontTitle });
  C.bar(ctx, 58, 542, 252, 12, lv.pct, { colors: [THEME.goldDeep, THEME.gold] });
  if (t.bio) C.wrap(ctx, strip(t.bio), 58, 580, 252, 17, { size: 13, maxLines: 2, color: THEME.muted });

  // estatísticas
  C.panel(ctx, 352, 86, 614, 172, { label: 'Estatísticas' });
  const s = t.stats || {};
  const cells = [
    ['coins', 'Moedas', fmt(t.money), true], ['paw-print', 'Primais', fmt(totalCreatures)],
    ['circle-dot', 'Capturas', fmt(s.captures)], ['book-open', 'Códex', `${t.codex?.caught?.length || 0}/${Object.keys(SPECIES).length}`],
    ['swords', 'Vitórias', fmt(s.battlesWon)], ['trophy', 'PvP', `${s.pvpWins || 0}V / ${s.pvpLosses || 0}D`, true],
    ['sparkles', 'Brilhantes', fmt(s.shinies), true], ['egg', 'Ovos', fmt(s.eggsHatched)]
  ];
  for (let i = 0; i < cells.length; i++) {
    const [icon, label, value, gold] = cells[i];
    await statCell(ctx, 372 + (i % 4) * 148, 132 + Math.floor(i / 4) * 62, icon, label, value, { gold, accent: theme.accent });
  }

  // insígnias
  C.panel(ctx, 352, 270, 300, 124, { label: 'Insígnias' });
  for (let i = 0; i < 8; i++) {
    const a = regionOf(t).arenas[i]; const has = t.badges?.includes(a.id);
    const cx = 386 + (i % 4) * 66; const cy = 316 + Math.floor(i / 4) * 44;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = has ? THEME.purpleDeep : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = has ? THEME.gold : 'rgba(255,255,255,0.2)'; ctx.lineWidth = has ? 2.5 : 1.5; ctx.stroke();
    await C.drawIcon(ctx, ICONS[`t_${a.type}`], cx - 10, cy - 10, 20, has ? '#fff' : 'rgba(255,255,255,0.25)');
  }
  if (t.leagueWins) await C.pill(ctx, 196, 104, `Campeão ×${t.leagueWins}`, 'crown', { h: 24 });

  // progresso
  C.panel(ctx, 666, 270, 300, 124, { label: 'Progresso' });
  const rows = [
    ['award', 'Conquistas', `${achievements.done}/${achievements.total}`, achievements.done / Math.max(1, achievements.total)],
    ['list-checks', 'Missões de hoje', missions ? `${missions.daily.filter(m => m.done).length}/${missions.daily.length}` : '—', missions ? missions.daily.filter(m => m.done).length / Math.max(1, missions.daily.length) : 0]
  ];
  for (let i = 0; i < rows.length; i++) {
    const [icon, label, value, p] = rows[i];
    const y = 312 + i * 40;
    await C.drawIcon(ctx, icon, 684, y - 14, 18, theme.accent);
    C.text(ctx, label, 710, y, { size: 13, weight: 800, color: THEME.muted });
    C.text(ctx, value, 948, y, { size: 14, weight: 900, align: 'right' });
    C.bar(ctx, 684, y + 8, 264, 8, p, { colors: [THEME.goldDeep, THEME.gold] });
  }

  // equipe atual
  C.panel(ctx, 352, 406, 614, 210, { label: 'Equipe atual' });
  for (let i = 0; i < 6; i++) {
    const x = 368 + i * 99; const y = 440;
    C.roundRect(ctx, x, y, 90, 160, 12); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    const c = party[i];
    if (!c) { await C.drawIcon(ctx, 'circle-dashed', x + 27, y + 46, 36, 'rgba(196,181,253,0.3)'); continue; }
    if (c.isEgg) { await C.drawIcon(ctx, 'egg', x + 21, y + 22, 48, '#fff'); C.text(ctx, 'Ovo', x + 45, y + 112, { size: 13, weight: 900, align: 'center' }); continue; }
    await C.sprite(ctx, c.speciesId, x + 9, y + 6, 72, { shiny: c.shiny, art: arts[c.speciesId], glow: false, fainted: c.hp <= 0 });
    C.text(ctx, `Nv. ${c.level}`, x + 45, y + 100, { size: 15, weight: 900, align: 'center', color: c.shiny ? THEME.goldSoft : '#fff' });
    C.text(ctx, nameOf(c), x + 45, y + 118, { size: 11, weight: 800, align: 'center', color: THEME.muted, max: 84 });
    const hp = calcStats(c.speciesId, c.level, c.genes, c.training, c.nature).hp;
    const p = hp ? c.hp / hp : 0;
    C.bar(ctx, x + 10, y + 132, 70, 7, p, { colors: C.hpColors(p) });
    C.text(ctx, `${c.hp}/${hp}`, x + 45, y + 154, { size: 10, weight: 800, align: 'center', color: THEME.dim });
  }
  return C.encode(canvas);
}

// Pontinhos de nível das conquistas
function tierPips(ctx, x, y, reached, total) {
  for (let n = 0; n < total; n++) C.diamond(ctx, x + n * 16, y, 8, n < reached ? THEME.gold : 'rgba(255,255,255,0.12)');
}

// ── Conquistas ──
async function achievementsCard(list, { name = '', done = 0, total = 0 } = {}) {
  const rowsN = Math.ceil(list.length / 2);
  const { canvas, ctx, W, H } = C.make(1000, 128 + rowsN * 74);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'CONQUISTAS', { sub: `${strip(name)} • ${done} de ${total} níveis conquistados` });
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const x = 36 + (i % 2) * 468; const y = 106 + Math.floor(i / 2) * 74;
    C.panel(ctx, x, y, 456, 64, { glow: a.claimable > 0 });
    const cx = x + 34; const cy = y + 32;
    ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2);
    ctx.fillStyle = a.reached ? THEME.purpleDeep : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = a.complete ? THEME.gold : a.reached ? THEME.purpleGlow : 'rgba(255,255,255,0.18)'; ctx.lineWidth = a.complete ? 3 : 2; ctx.stroke();
    await C.drawIcon(ctx, ICONS[a.icon], cx - 12, cy - 12, 24, a.reached ? '#fff' : 'rgba(255,255,255,0.35)');
    C.text(ctx, a.name, x + 68, y + 26, { size: 16, family: THEME.fontTitle, max: 200, color: a.reached ? '#fff' : THEME.muted });
    tierPips(ctx, x + 280, y + 20, a.reached, a.tiers);
    const goal = a.next ?? a.goals[a.goals.length - 1];
    C.text(ctx, a.complete ? 'Completa' : `${fmt(a.value)}/${fmt(goal)}`, x + 440, y + 26, { size: 13, weight: 900, align: 'right', color: a.complete ? THEME.goldSoft : THEME.text });
    C.bar(ctx, x + 68, y + 38, a.claimable ? 312 : 372, 10, a.pct, { colors: a.complete ? [THEME.goldDeep, THEME.gold] : [THEME.purpleDeep, THEME.purpleGlow] });
    if (a.claimable) {
      await C.drawIcon(ctx, 'gift', x + 392, y + 33, 18, THEME.gold);
      C.text(ctx, `+${a.claimable}`, x + 440, y + 50, { size: 13, weight: 900, align: 'right', color: THEME.gold });
    }
  }
  return C.encode(canvas);
}

// Linha de missão
async function missionRow(ctx, x, y, w, h, m, { weekly = false } = {}) {
  C.panel(ctx, x, y, w, h, { glow: m.done && !m.claimed });
  C.roundRect(ctx, x + 14, y + (h - 60) / 2, 60, 60, 14);
  ctx.fillStyle = m.claimed ? 'rgba(255,255,255,0.08)' : weekly ? THEME.purpleDeep : THEME.purple; ctx.fill();
  if (weekly) { C.roundRect(ctx, x + 14, y + (h - 60) / 2, 60, 60, 14); ctx.strokeStyle = THEME.gold; ctx.lineWidth = 2; ctx.stroke(); }
  await C.drawIcon(ctx, ICONS[m.icon], x + 28, y + h / 2 - 16, 32, m.claimed ? 'rgba(255,255,255,0.45)' : '#fff');
  C.text(ctx, m.text, x + 92, y + 32, { size: 19, weight: 900, max: w - 430, color: m.claimed ? THEME.muted : '#fff' });
  C.bar(ctx, x + 92, y + 44, w - 330, 12, m.value / m.goal, { colors: m.done ? [THEME.goldDeep, THEME.gold] : [THEME.purpleDeep, THEME.purpleGlow] });
  C.text(ctx, `${fmt(m.value)}/${fmt(m.goal)}`, x + 92 + (w - 330), y + 32, { size: 15, weight: 900, align: 'right', color: m.done ? THEME.goldSoft : THEME.text });
  C.text(ctx, `Prêmio: ${m.rewardLine}`, x + 92, y + 76, { size: 12, weight: 800, color: THEME.dim, max: w - 330 });
  const sx = x + w - 196;
  if (m.claimed) {
    await C.drawIcon(ctx, 'circle-check', sx, y + h / 2 - 14, 28, THEME.purpleGlow);
    C.text(ctx, 'Coletada', sx + 38, y + h / 2 + 6, { size: 16, weight: 900, color: THEME.muted });
  } else if (m.done) {
    await C.drawIcon(ctx, 'gift', sx, y + h / 2 - 14, 28, THEME.gold);
    C.text(ctx, 'Pronta!', sx + 38, y + h / 2 + 6, { size: 18, weight: 900, color: THEME.gold });
  } else {
    await C.drawIcon(ctx, 'hourglass', sx, y + h / 2 - 14, 28, THEME.purpleSoft);
    C.text(ctx, `${Math.floor((m.value / m.goal) * 100)}%`, sx + 38, y + h / 2 + 6, { size: 18, weight: 900 });
  }
}

// ── Missões ──
async function missionsCard(state, { name = '', rewardLine } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 580);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'MISSÕES', { sub: `${strip(name)} • renovam todo dia e toda segunda-feira` });
  C.text(ctx, 'DIÁRIAS', 44, 122, { size: 14, weight: 800, color: THEME.purpleSoft, family: THEME.fontTitle });
  for (let i = 0; i < state.daily.length; i++) await missionRow(ctx, 36, 132 + i * 96, 928, 88, { ...state.daily[i], rewardLine: rewardLine(state.daily[i].reward) });
  if (state.weekly) {
    C.text(ctx, 'SEMANAL', 44, 444, { size: 14, weight: 800, color: THEME.gold, family: THEME.fontTitle });
    await missionRow(ctx, 36, 454, 928, 88, { ...state.weekly, rewardLine: rewardLine(state.weekly.reward) }, { weekly: true });
  }
  return C.encode(canvas);
}

// ── Ping ──
async function pingCard({ gateway, api, db, uptime, memory, guilds }) {
  const { canvas, ctx, W, H } = C.make(1000, 330);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'STATUS DO PRIMALIS');
  const quality = ms => (ms == null || ms < 0 ? ['Indisponível', 0] : ms < 120 ? ['Excelente', 1] : ms < 250 ? ['Boa', 0.7] : ms < 500 ? ['Lenta', 0.4] : ['Instável', 0.15]);
  const boxes = [['wifi', 'Gateway', gateway], ['zap', 'Resposta', api], ['database', 'Banco de dados', db]];
  for (let i = 0; i < boxes.length; i++) {
    const [icon, label, ms] = boxes[i];
    const x = 36 + i * 314; const y = 96;
    const [q, p] = quality(ms);
    C.panel(ctx, x, y, 298, 150, { glow: true });
    C.roundRect(ctx, x + 18, y + 20, 54, 54, 14); ctx.fillStyle = THEME.purple; ctx.fill();
    await C.drawIcon(ctx, icon, x + 31, y + 33, 28, '#fff');
    C.text(ctx, label.toUpperCase(), x + 86, y + 40, { size: 13, weight: 900, color: THEME.muted, family: THEME.fontTitle });
    C.text(ctx, ms == null || ms < 0 ? '—' : `${Math.round(ms)} ms`, x + 86, y + 72, { size: 30, weight: 900, color: '#fff' });
    C.bar(ctx, x + 18, y + 98, 262, 12, p, { colors: p >= 0.7 ? [THEME.goldDeep, THEME.gold] : [THEME.purpleDeep, THEME.purpleGlow] });
    C.text(ctx, q, x + 18, y + 134, { size: 15, weight: 900, color: p >= 0.7 ? THEME.goldSoft : THEME.purpleSoft });
  }
  const foot = [['clock', `Online há ${uptime}`], ['cpu', `${memory} MB de memória`], ['server', `${guilds} servidor(es)`]];
  for (let i = 0; i < foot.length; i++) {
    const x = 60 + i * 314;
    await C.drawIcon(ctx, foot[i][0], x, 266, 20, THEME.purpleSoft);
    C.text(ctx, foot[i][1], x + 30, 282, { size: 15, weight: 800, color: THEME.muted });
  }
  return C.encode(canvas);
}

// Miniatura do treinador (cabeçalho da central)
async function avatarThumb(t, lv) {
  const { canvas, ctx, W, H } = C.make(256, 256);
  const theme = themeOf(t);
  C.roundRect(ctx, 0, 0, W, H, 40); ctx.save(); ctx.clip();
  C.background(ctx, W, H, theme.colors);
  const rg = ctx.createRadialGradient(128, 120, 10, 128, 120, 130);
  rg.addColorStop(0, 'rgba(196,181,253,0.45)'); rg.addColorStop(1, 'rgba(196,181,253,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  drawTrainer(ctx, 140, 214, 1.4, t.look || {}); // retrato de busto
  ctx.restore();
  C.roundRect(ctx, 3, 3, W - 6, H - 6, 38); ctx.strokeStyle = THEME.gold; ctx.lineWidth = 5; ctx.stroke();
  if (lv) levelBadge(ctx, 52, 52, 34, lv.level);
  return C.encode(canvas);
}

module.exports = require('./limit').limited({ profileCard, achievementsCard, missionsCard, pingCard, levelBadge, avatarThumb });
