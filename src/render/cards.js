'use strict';
// Cartões gerados pelo bot (PNG). Tema roxo + branco.
const C = require('./canvas');
const { THEME } = require('./theme');
const { SPECIES, RARITY, PREVO } = require('../data/species');
const { MOVES } = require('../data/moves');
const { TYPES } = require('../data/types');
const { STATUS, ITEMS } = require('../data/items');
const { NATURES, STAT_NAMES, ZONE, ARENAS } = require('../data/world');
const { SKINS, HAIR_COLORS, OUTFITS, THEMES, TITLES } = require('../data/cosmetics');
const { calcStats, xpForLevel, MAX_LEVEL } = require('../engine/stats');
const { mood, healthLabel, isSleeping } = require('../engine/care');
const { ICONS, ITEM_ICON, strip } = require('../util/emojis');

const pct = (a, b) => (b > 0 ? a / b : 0);
const nameOf = c => c.nickname || SPECIES[c.speciesId].name;
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const genderIcon = g => (g === 'F' ? 'venus' : g === 'M' ? 'mars' : 'circle-dashed');

function xpProgress(c) {
  const sp = SPECIES[c.speciesId];
  if (c.level >= MAX_LEVEL) return { cur: 1, need: 1, pct: 1 };
  const a = xpForLevel(sp.growth, c.level); const b = xpForLevel(sp.growth, c.level + 1);
  return { cur: c.xp - a, need: b - a, pct: pct(c.xp - a, b - a) };
}

// ── Ficha completa do primal ──
async function creatureCard(c, { owner = '', art } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 640);
  const sp = SPECIES[c.speciesId];
  C.background(ctx, W, H);
  C.frame(ctx, W, H, nameOf(c));
  const stats = calcStats(c.speciesId, c.level, c.genes, c.training, c.nature);
  const care = c.care || {};
  const rar = RARITY[sp.rarity];

  // Coluna esquerda
  C.panel(ctx, 34, 86, 320, 520, { glow: true });
  await C.portrait(ctx, 64, 106, 260, c.speciesId, { shiny: c.shiny, art, ribbon: c.shiny ? 'BRILHANTE' : null });
  C.text(ctx, sp.name.toUpperCase(), 194, 404, { size: 22, family: THEME.fontTitle, align: 'center', color: '#fff' });
  C.text(ctx, `#${String(sp.num).padStart(3, '0')}  •  ${rar.name}`, 194, 430, { size: 15, weight: 800, align: 'center', color: THEME.purpleSoft });
  const tw = await measureTypes(ctx, sp.types);
  await C.typePills(ctx, 194 - tw / 2, 444, sp.types);
  C.text(ctx, `Temperamento: ${NATURES[c.nature]?.name || '—'}`, 194, 500, { size: 15, weight: 700, align: 'center', color: THEME.muted });
  await C.drawIcon(ctx, genderIcon(c.gender), 120, 512, 18, '#fff');
  C.text(ctx, `${c.gender === 'F' ? 'Fêmea' : c.gender === 'M' ? 'Macho' : 'Sem gênero'}  •  ${c.record?.wins || 0} vitórias`, 144, 527, { size: 15, weight: 700, color: THEME.muted });
  C.text(ctx, `Dono: ${owner}`, 194, 556, { size: 14, weight: 800, align: 'center', color: THEME.purpleGlow, max: 290 });
  C.text(ctx, `Capturado no nv. ${c.caughtLevel || c.level} • ${ZONE[c.caughtZone]?.name || 'Origem desconhecida'}`, 194, 580, { size: 12, weight: 700, align: 'center', color: THEME.dim, max: 290 });

  // Coluna direita — barras
  C.panel(ctx, 372, 86, 594, 250, { glow: true });
  const xp = xpProgress(c);
  C.text(ctx, `NÍVEL ${c.level}`, 396, 122, { size: 24, family: THEME.fontTitle, color: '#fff' });
  C.text(ctx, c.level >= MAX_LEVEL ? 'NÍVEL MÁXIMO' : `XP: ${fmt(xp.cur)} / ${fmt(xp.need)}`, 942, 120, { size: 15, weight: 800, align: 'right', color: '#fff' });
  C.bar(ctx, 396, 132, 546, 14, xp.pct, { colors: ['#7c3aed', '#e9d5ff'] });
  const hpP = pct(c.hp, stats.hp);
  C.meter(ctx, 396, 176, 260, 'PV', `${c.hp} / ${stats.hp}`, hpP, C.hpColors(hpP));
  C.meter(ctx, 682, 176, 260, 'Saúde', `${care.health ?? 100}% (${healthLabel(care)})`, (care.health ?? 100) / 100, ['#6d28d9', '#ddd6fe']);
  C.meter(ctx, 396, 226, 260, 'Fome', `${care.hunger ?? 80}%`, (care.hunger ?? 80) / 100, ['#7c3aed', '#d8b4fe']);
  C.meter(ctx, 682, 226, 260, 'Energia', `${care.energy ?? 100}%`, (care.energy ?? 100) / 100, ['#4c1d95', '#a5b4fc']);
  const m = mood(care);
  C.meter(ctx, 396, 276, 546, `Felicidade (${m.label})`, `${care.happiness ?? 70}%`, (care.happiness ?? 70) / 100, ['#9333ea', '#f5d0fe']);
  if (isSleeping(care)) await C.pill(ctx, 820, 300, 'Dormindo', 'bed');
  else if (c.status) await C.pill(ctx, 820, 300, STATUS[c.status].name, ICONS[`st_${c.status}`]);

  // Atributos
  C.panel(ctx, 372, 350, 290, 256, { label: 'Atributos' });
  const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  const nat = NATURES[c.nature] || {};
  keys.forEach((k, i) => {
    const y = 398 + i * 34;
    const color = nat.plus === k ? '#f0abfc' : nat.minus === k ? '#93c5fd' : THEME.muted;
    C.text(ctx, STAT_NAMES[k], 390, y, { size: 14, weight: 800, color });
    C.text(ctx, String(stats[k]), 644, y, { size: 15, weight: 900, color: '#fff', align: 'right' });
    C.bar(ctx, 486, y - 11, 110, 9, Math.min(1, stats[k] / (k === 'hp' ? 400 : 300)));
    C.text(ctx, `${c.genes?.[k] ?? 0}`, 612, y, { size: 11, weight: 800, color: THEME.dim, align: 'right' });
  });

  // Golpes
  C.panel(ctx, 676, 350, 290, 256, { label: 'Golpes' });
  const moves = c.moves || [];
  for (let i = 0; i < 4; i++) {
    const y = 372 + i * 56;
    const mv = moves[i] && MOVES[moves[i].id];
    C.roundRect(ctx, 692, y, 258, 46, 10); ctx.fillStyle = mv ? 'rgba(124,58,237,0.35)' : 'rgba(255,255,255,0.04)'; ctx.fill();
    ctx.strokeStyle = 'rgba(196,181,253,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    if (!mv) { C.text(ctx, '—', 821, y + 29, { size: 16, align: 'center', color: THEME.dim }); continue; }
    await C.drawIcon(ctx, ICONS[`t_${mv.type}`], 702, y + 13, 20, '#fff');
    C.text(ctx, mv.name, 732, y + 21, { size: 15, weight: 800, color: '#fff', max: 150 });
    C.text(ctx, `${mv.cat === 'F' ? 'Físico' : mv.cat === 'E' ? 'Especial' : 'Status'}${mv.power ? ` • Poder ${mv.power}` : ''}`, 732, y + 38, { size: 12, weight: 700, color: THEME.muted });
    C.text(ctx, `${moves[i].pp}/${mv.pp}`, 940, y + 29, { size: 13, weight: 900, color: '#fff', align: 'right' });
  }
  if (c.pendingMoves?.length) await C.pill(ctx, 690, 600 - 6, `${c.pendingMoves.length} golpe(s) para aprender`, 'book-open', { h: 24 });
  return C.encode(canvas);
}

async function measureTypes(ctx, types) {
  ctx.font = C.font(14, 800);
  return types.reduce((a, t) => a + ctx.measureText(TYPES[t].name).width + 40 + 8, -8);
}

// ── Cena de batalha ──
async function battleScene(state, { zone, arts = {}, heading } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 560);
  const z = ZONE[zone];
  C.background(ctx, W, H, z ? z.colors : undefined);
  // horizonte
  const hz = ctx.createLinearGradient(0, H * 0.45, 0, H);
  hz.addColorStop(0, 'rgba(76,29,149,0)'); hz.addColorStop(1, 'rgba(46,16,101,0.85)');
  ctx.fillStyle = hz; ctx.fillRect(0, H * 0.45, W, H * 0.55);
  C.frame(ctx, W, H, heading || (z ? z.name : 'Batalha'));

  const me = state.sides[0].team[state.sides[0].active];
  const foe = state.sides[1].team[state.sides[1].active];
  const captured = state.endReason === 'capture';

  // Primal oponente (topo direita)
  await C.platform(ctx, 735, 300, 170, 42);
  if (captured) {
    await C.drawIcon(ctx, 'circle-dot', 695, 200, 80, '#fff');
  } else {
    await C.sprite(ctx, foe.speciesId, 640, 110, 190, { shiny: foe.shiny, art: arts[foe.speciesId], fainted: foe.hp <= 0 });
    if (state.flash === 1) await hitSpark(ctx, 735, 205);
  }
  // Primal do jogador (baixo esquerda)
  await C.platform(ctx, 270, 482, 190, 46);
  await C.sprite(ctx, me.speciesId, 150, 250, 230, { shiny: me.shiny, art: arts[me.speciesId], flip: true, fainted: me.hp <= 0 });
  if (state.flash === 0) await hitSpark(ctx, 265, 365);

  // Caixas de informação
  await infoBox(ctx, 44, 92, 380, 112, foe, state.sides[1], { showHpNumbers: state.kind === 'pvp' ? false : false });
  await infoBox(ctx, 566, 400, 394, 124, me, state.sides[0], { showHpNumbers: true, showXp: state.kind !== 'pvp' });

  // Turno + último golpe
  await C.pill(ctx, 44, 218, `Turno ${Math.max(1, state.turn - (state.over ? 1 : 0))}`, 'timer', { h: 26 });
  if (state.lastMove) {
    const mv = MOVES[state.lastMove.moveId];
    const who = state.lastMove.side === 0 ? nameOf(me) : nameOf(foe);
    const label = `${strip(who)} usou ${mv?.name || 'Esforço Final'}`;
    ctx.font = C.font(16, 900);
    const w = ctx.measureText(label).width + 56;
    const x = (W - w) / 2; const y = 330;
    C.roundRect(ctx, x, y, w, 38, 19); ctx.fillStyle = 'rgba(109,40,217,0.92)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    await C.drawIcon(ctx, ICONS[`t_${mv?.type || 'neutro'}`], x + 14, y + 9, 20, '#fff');
    C.text(ctx, label, x + 42, y + 25, { size: 16, weight: 900, color: '#fff' });
  }
  if (state.over) {
    const label = captured ? 'CAPTURADO!' : state.endReason === 'run' ? 'FUGA' : state.endReason === 'forfeit' ? 'DESISTÊNCIA' : state.winner === 0 ? 'VITÓRIA!' : 'DERROTA';
    ctx.save(); ctx.globalAlpha = 0.9;
    C.roundRect(ctx, W / 2 - 170, 250, 340, 64, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    C.text(ctx, label, W / 2, 294, { size: 32, family: THEME.fontTitle, align: 'center', color: THEME.purpleDeep });
  }
  return C.encode(canvas);
}

async function hitSpark(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = '#c4b5fd'; ctx.shadowBlur = 14;
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + 0.3; const r1 = 26; const r2 = i % 2 ? 56 : 74;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
  }
  ctx.restore();
}

async function infoBox(ctx, x, y, w, h, b, side, { showHpNumbers, showXp } = {}) {
  C.panel(ctx, x, y, w, h, { glow: true });
  const name = strip(b.nickname || SPECIES[b.speciesId].name);
  C.text(ctx, name, x + 18, y + 34, { size: 21, family: THEME.fontTitle, color: '#fff', max: w - 150 });
  await C.drawIcon(ctx, genderIcon(b.gender), x + w - 120, y + 17, 18, '#fff');
  C.text(ctx, `Nv. ${b.level}`, x + w - 18, y + 33, { size: 18, weight: 900, color: '#fff', align: 'right' });
  const p = pct(b.hp, b.maxHp);
  C.text(ctx, 'PV', x + 18, y + 64, { size: 13, weight: 900, color: THEME.purpleSoft, family: THEME.fontTitle });
  C.bar(ctx, x + 52, y + 52, w - 72, 14, p, { colors: C.hpColors(p) });
  if (showHpNumbers) C.text(ctx, `${b.hp} / ${b.maxHp}`, x + w - 20, y + 90, { size: 15, weight: 900, color: '#fff', align: 'right' });
  if (b.status) await C.pill(ctx, x + 18, y + 74, STATUS[b.status].short, ICONS[`st_${b.status}`], { h: 24 });
  if (b.confusion > 0) await C.pill(ctx, x + (b.status ? 110 : 18), y + 74, 'Confuso', 'orbit', { h: 24 });
  // cápsulas da equipe
  const dots = side.team.length;
  for (let i = 0; i < dots; i++) {
    const cx = x + 18 + i * 18; const cy = y + h - 14;
    ctx.beginPath(); ctx.arc(cx + 6, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = side.team[i].hp > 0 ? '#c4b5fd' : 'rgba(255,255,255,0.15)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  }
  if (showXp) {
    const sp = SPECIES[b.speciesId];
    const a = xpForLevel(sp.growth, b.level); const n = xpForLevel(sp.growth, b.level + 1);
    C.bar(ctx, x + 140, y + h - 20, w - 160, 7, b.level >= MAX_LEVEL ? 1 : pct(b.xp - a, n - a), { colors: ['#a78bfa', '#ffffff'] });
  }
}

// ── Aparição selvagem ──
async function spawnCard(creature, zoneId, { status = 'active', by = null, expiresIn = null, art } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 460);
  const z = ZONE[zoneId] || ZONE.campos;
  const sp = SPECIES[creature.speciesId];
  C.background(ctx, W, H, z.colors);
  const headings = { active: 'UM PRIMAL SELVAGEM APARECEU!', captured: 'PRIMAL CAPTURADO!', fled: 'O PRIMAL FUGIU...', defeated: 'O PRIMAL FOI DERROTADO' };
  C.frame(ctx, W, H, headings[status]);
  await C.platform(ctx, 270, 390, 190, 44);
  if (status === 'fled') await C.sprite(ctx, creature.speciesId, 150, 110, 240, { silhouette: true, art });
  else await C.sprite(ctx, creature.speciesId, 150, 110, 240, { shiny: creature.shiny, art, fainted: status === 'defeated' });
  if (status === 'captured') await C.drawIcon(ctx, 'circle-dot', 340, 300, 60, '#fff');

  C.panel(ctx, 500, 96, 460, 330, { glow: true });
  C.text(ctx, sp.name.toUpperCase(), 524, 140, { size: 30, family: THEME.fontTitle, color: '#fff', max: 330 });
  C.text(ctx, `Nv. ${creature.level}`, 936, 138, { size: 22, weight: 900, color: '#fff', align: 'right' });
  await C.typePills(ctx, 524, 158, sp.types);
  const rar = RARITY[sp.rarity];
  await C.pill(ctx, 524, 196, rar.name, ICONS[`r_${sp.rarity}`], { color: '#4c1d95' });
  if (creature.shiny) await C.pill(ctx, 660, 196, 'Brilhante', 'sparkles', { color: '#9333ea' });
  C.wrap(ctx, sp.desc, 524, 256, 412, 22, { size: 16, maxLines: 3 });
  await C.drawIcon(ctx, 'map', 524, 336, 20, THEME.purpleSoft);
  C.text(ctx, `${z.name}`, 552, 352, { size: 16, weight: 800, color: THEME.purpleSoft });
  if (status === 'active' && expiresIn) { await C.drawIcon(ctx, 'clock', 524, 372, 20, THEME.purpleSoft); C.text(ctx, `Foge em ${expiresIn}`, 552, 388, { size: 16, weight: 800, color: THEME.purpleSoft }); }
  if (by) { await C.drawIcon(ctx, 'user', 524, 372, 20, '#fff'); C.text(ctx, by, 552, 388, { size: 16, weight: 900, color: '#fff', max: 380 }); }
  return C.encode(canvas);
}

// ── Expedição ──
async function expeditionCard(r, { art } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 560);
  const z = ZONE[r.zone];
  C.background(ctx, W, H, z.colors);
  C.frame(ctx, W, H, `EXPEDIÇÃO  |  ${z.name.toUpperCase()}`);
  const c = r.creature;
  C.panel(ctx, 34, 86, 290, 440, { glow: true });
  await C.portrait(ctx, 64, 112, 230, c.speciesId, { shiny: c.shiny, art, ribbon: r.levelUp ? `SUBIU DE NÍVEL! NV.${c.level}` : null });
  C.text(ctx, nameOf(c).toUpperCase(), 179, 384, { size: 21, family: THEME.fontTitle, align: 'center', color: '#fff', max: 260 });
  C.text(ctx, `Nv. ${c.level}  •  ${SPECIES[c.speciesId].name}`, 179, 410, { size: 15, weight: 800, align: 'center', color: THEME.muted });
  C.meter(ctx, 58, 440, 242, 'Energia', `${c.care.energy}%`, c.care.energy / 100, ['#4c1d95', '#a5b4fc']);
  C.meter(ctx, 58, 482, 242, 'Fome', `${c.care.hunger}%`, c.care.hunger / 100, ['#7c3aed', '#d8b4fe']);
  C.text(ctx, `Explorador: ${r.ownerName}`, 179, 522, { size: 12, weight: 800, align: 'center', color: THEME.purpleGlow, max: 260 });

  // caixas de resultado
  C.panel(ctx, 342, 86, 300, 92, { label: 'Moedas encontradas' });
  C.text(ctx, `+${fmt(r.coins)}`, 360, 152, { size: 30, family: THEME.fontTitle, color: THEME.gold });
  C.text(ctx, `Saldo: ${fmt(r.balance)}`, 626, 150, { size: 13, weight: 800, color: THEME.muted, align: 'right' });
  C.panel(ctx, 656, 86, 310, 92, { label: 'Experiência ganha' });
  C.text(ctx, `+${fmt(r.xp)} XP`, 674, 152, { size: 30, family: THEME.fontTitle, color: '#fff' });
  const xp = xpProgress(c);
  C.text(ctx, `${fmt(xp.cur)}/${fmt(xp.need)}`, 950, 150, { size: 13, weight: 800, color: THEME.muted, align: 'right' });

  C.panel(ctx, 342, 192, 624, 104, { label: 'Comidas coletadas' });
  await itemRow(ctx, 360, 232, r.foods, 'Nenhuma comida encontrada desta vez.');
  C.panel(ctx, 342, 310, 624, 104, { label: 'Itens e achados raros' });
  await itemRow(ctx, 360, 350, r.items, 'Nenhum item raro encontrado desta vez.', true);
  C.panel(ctx, 342, 428, 624, 98, { label: r.encounter ? 'Encontro!' : 'Relatório' });
  C.wrap(ctx, r.encounter ? `Um ${SPECIES[r.encounter.speciesId].name} selvagem (Nv. ${r.encounter.level}) seguiu seu primal de volta! Batalhe para tentar capturá-lo.` : (r.injured ? 'A zona era perigosa demais: seu primal voltou ferido e trouxe menos recompensas.' : z.desc), 360, 478, 590, 22, { size: 16, color: '#fff', maxLines: 2 });
  return C.encode(canvas);
}

async function itemRow(ctx, x, y, list, empty, rare = false) {
  if (!list?.length) { C.text(ctx, empty, x, y + 22, { size: 15, weight: 700, color: THEME.dim }); return; }
  let cx = x; let cy = y;
  for (const [id, qty] of list) {
    const it = ITEMS[id];
    const label = `${qty}× ${it.name}`;
    ctx.font = C.font(14, 800);
    const w = ctx.measureText(label).width + 42;
    if (cx + w > x + 590) { cx = x; cy += 34; }
    await C.pill(ctx, cx, cy, label, ICONS[ITEM_ICON[id]] || 'package', { color: rare ? '#6d28d9' : '#4c1d95' });
    cx += w + 8;
  }
}

// ── Evolução ──
async function evolutionCard(fromId, toId, { shiny, name, art = {} } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 420);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'EVOLUÇÃO!');
  await C.portrait(ctx, 90, 110, 240, fromId, { shiny, art: art[fromId] });
  await C.portrait(ctx, 670, 110, 240, toId, { shiny, art: art[toId], ribbon: 'NOVA FORMA' });
  await C.drawIcon(ctx, 'arrow-right', 440, 170, 120, '#fff');
  C.text(ctx, SPECIES[fromId].name, 210, 384, { size: 22, family: THEME.fontTitle, align: 'center' });
  C.text(ctx, SPECIES[toId].name, 790, 384, { size: 22, family: THEME.fontTitle, align: 'center' });
  C.text(ctx, `${strip(name || '')} evoluiu!`, 500, 330, { size: 20, weight: 900, align: 'center', color: THEME.purpleSoft });
  return C.encode(canvas);
}

// ── Códex ──
async function codexCard(speciesId, { seen, caught, art } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 560);
  const sp = SPECIES[speciesId];
  C.background(ctx, W, H);
  C.frame(ctx, W, H, `CÓDEX  •  #${String(sp.num).padStart(3, '0')}`);
  C.panel(ctx, 34, 86, 320, 440, { glow: true });
  await C.portrait(ctx, 64, 112, 260, speciesId, { silhouette: !seen, art });
  C.text(ctx, seen ? sp.name.toUpperCase() : '???', 194, 410, { size: 24, family: THEME.fontTitle, align: 'center' });
  if (seen) { const tw = await measureTypes(ctx, sp.types); await C.typePills(ctx, 194 - tw / 2, 426, sp.types); }
  await C.pill(ctx, 120, 470, caught ? 'Capturado' : seen ? 'Visto' : 'Desconhecido', caught ? 'circle-check' : seen ? 'eye' : 'circle-help');

  C.panel(ctx, 372, 86, 594, 150, { label: 'Descrição' });
  C.wrap(ctx, seen ? sp.desc : 'Você ainda não encontrou este primal. Explore novas zonas para descobri-lo!', 392, 140, 554, 24, { size: 17, color: '#fff', maxLines: 4 });
  C.panel(ctx, 372, 250, 290, 276, { label: 'Atributos base' });
  ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].forEach((k, i) => {
    const y = 292 + i * 36;
    C.text(ctx, STAT_NAMES[k], 390, y, { size: 14, weight: 800, color: THEME.muted });
    C.text(ctx, caught ? String(sp.base[k]) : '?', 644, y, { size: 15, weight: 900, align: 'right' });
    C.bar(ctx, 486, y - 11, 120, 9, caught ? sp.base[k] / 160 : 0);
  });
  C.panel(ctx, 676, 250, 290, 276, { label: 'Informações' });
  const rows = [
    ['Raridade', RARITY[sp.rarity].name],
    ['Crescimento', { rapido: 'Rápido', medio: 'Médio', medio_lento: 'Médio-lento', lento: 'Lento' }[sp.growth]],
    ['Grupo de ovo', sp.egg === 'indef' ? 'Não procria' : sp.egg[0].toUpperCase() + sp.egg.slice(1)],
    ['Taxa de captura', String(sp.catchRate)],
    ['Gênero', sp.female == null ? 'Sem gênero' : `${Math.round(sp.female * 100)}% fêmea`],
    ['Evolui', sp.evo ? (sp.evo.level ? `Nv. ${sp.evo.level}` : sp.evo.item ? ITEMS[sp.evo.item].name : 'Por troca') : '—']
  ];
  rows.forEach(([k, v], i) => {
    const y = 292 + i * 36;
    C.text(ctx, k, 694, y, { size: 14, weight: 800, color: THEME.muted });
    C.text(ctx, seen ? v : '?', 948, y, { size: 14, weight: 900, align: 'right', max: 140 });
  });
  return C.encode(canvas);
}

// ── Equipe ──
async function teamCard(party, { trainerName = '', arts = {} } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 600);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, `EQUIPE DE ${strip(trainerName).toUpperCase()}`);
  for (let i = 0; i < 6; i++) {
    const col = i % 3; const row = Math.floor(i / 3);
    const x = 40 + col * 312; const y = 90 + row * 250;
    C.panel(ctx, x, y, 296, 236, { glow: !!party[i] });
    const c = party[i];
    if (!c) { await C.drawIcon(ctx, 'circle-dashed', x + 118, y + 88, 60, 'rgba(196,181,253,0.35)'); C.text(ctx, 'Vazio', x + 148, y + 176, { size: 15, align: 'center', color: THEME.dim }); continue; }
    if (c.isEgg) {
      await C.drawIcon(ctx, 'egg', x + 98, y + 30, 100, '#fff');
      C.text(ctx, 'Ovo', x + 148, y + 170, { size: 20, family: THEME.fontTitle, align: 'center' });
      const left = Math.max(0, new Date(c.hatchAt).getTime() - Date.now());
      C.text(ctx, left ? `Choca em ${Math.ceil(left / 60000)} min` : 'Pronto para chocar!', x + 148, y + 196, { size: 14, weight: 800, align: 'center', color: THEME.purpleSoft });
      continue;
    }
    const stats = calcStats(c.speciesId, c.level, c.genes, c.training, c.nature);
    await C.sprite(ctx, c.speciesId, x + 20, y + 22, 120, { shiny: c.shiny, art: arts[c.speciesId], fainted: c.hp <= 0 });
    C.text(ctx, `#${i + 1}`, x + 280, y + 30, { size: 14, weight: 900, align: 'right', color: THEME.dim });
    C.text(ctx, nameOf(c), x + 152, y + 64, { size: 18, family: THEME.fontTitle, max: 130 });
    C.text(ctx, `Nv. ${c.level}`, x + 152, y + 90, { size: 16, weight: 900, color: THEME.purpleSoft });
    await C.drawIcon(ctx, genderIcon(c.gender), x + 214, y + 76, 16, '#fff');
    const m = mood(c.care || {});
    C.text(ctx, m.label, x + 152, y + 114, { size: 13, weight: 800, color: THEME.muted });
    const p = pct(c.hp, stats.hp);
    C.text(ctx, `PV ${c.hp}/${stats.hp}`, x + 20, y + 170, { size: 13, weight: 900 });
    C.bar(ctx, x + 20, y + 178, 256, 11, p, { colors: C.hpColors(p) });
    C.bar(ctx, x + 20, y + 200, 80, 7, (c.care?.hunger ?? 80) / 100, { colors: ['#7c3aed', '#d8b4fe'] });
    C.bar(ctx, x + 108, y + 200, 80, 7, (c.care?.energy ?? 100) / 100, { colors: ['#4c1d95', '#a5b4fc'] });
    C.bar(ctx, x + 196, y + 200, 80, 7, (c.care?.happiness ?? 70) / 100, { colors: ['#9333ea', '#f5d0fe'] });
    C.text(ctx, 'Fome', x + 20, y + 224, { size: 11, weight: 800, color: THEME.dim });
    C.text(ctx, 'Energia', x + 108, y + 224, { size: 11, weight: 800, color: THEME.dim });
    C.text(ctx, 'Felicidade', x + 196, y + 224, { size: 11, weight: 800, color: THEME.dim });
    if (c.status) await C.pill(ctx, x + 152, y + 124, STATUS[c.status].short, ICONS[`st_${c.status}`], { h: 22 });
  }
  return C.encode(canvas);
}

// ── Treinador (avatar desenhado) ──
function drawTrainer(ctx, cx, cy, s, look) {
  const skin = (SKINS.find(x => x.id === look.skin) || SKINS[1]).color;
  const hairC = (HAIR_COLORS.find(x => x.id === look.hairColor) || HAIR_COLORS[1]).color;
  const outfit = OUTFITS.find(x => x.id === look.outfit) || OUTFITS[0];
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineJoin = 'round';
  const outline = 'rgba(10,4,24,0.9)';
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 150, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
  // pernas
  ctx.fillStyle = '#1f1638';
  C.roundRect(ctx, -34, 80, 28, 70, 10); ctx.fill(); C.roundRect(ctx, 6, 80, 28, 70, 10); ctx.fill();
  ctx.fillStyle = '#fff'; C.roundRect(ctx, -38, 138, 36, 14, 6); ctx.fill(); C.roundRect(ctx, 2, 138, 36, 14, 6); ctx.fill();
  // cabelo longo atrás
  if (['longo', 'rabo', 'cacheado'].includes(look.hair)) {
    ctx.fillStyle = hairC;
    if (look.hair === 'longo') { C.roundRect(ctx, -58, -70, 116, 130, 40); ctx.fill(); }
    if (look.hair === 'rabo') { ctx.beginPath(); ctx.ellipse(52, -30, 18, 46, 0.4, 0, Math.PI * 2); ctx.fill(); }
    if (look.hair === 'cacheado') for (const [x, y] of [[-52, -40], [52, -40], [-56, 0], [56, 0]]) { ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); }
  }
  // corpo
  ctx.fillStyle = outfit.color; ctx.strokeStyle = outline; ctx.lineWidth = 3;
  C.roundRect(ctx, -48, 10, 96, 84, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outfit.accent; C.roundRect(ctx, -48, 46, 96, 10, 4); ctx.fill();
  if (look.accessory === 'faixa') { ctx.fillStyle = '#fcd34d'; ctx.save(); ctx.rotate(-0.6); ctx.fillRect(-70, 30, 140, 12); ctx.restore(); }
  // braços
  ctx.fillStyle = outfit.color;
  C.roundRect(ctx, -70, 16, 24, 64, 12); ctx.fill(); ctx.stroke(); C.roundRect(ctx, 46, 16, 24, 64, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(-58, 84, 11, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(58, 84, 11, 0, Math.PI * 2); ctx.fill();
  // cabeça
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -30, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // olhos
  ctx.fillStyle = '#1b1030';
  ctx.beginPath(); ctx.ellipse(-18, -26, 7, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(18, -26, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-16, -30, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(20, -30, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,114,182,0.45)'; ctx.beginPath(); ctx.ellipse(-30, -8, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(30, -8, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3b1d2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -10, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // cabelo frente
  ctx.fillStyle = hairC; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
  if (look.hair !== 'careca') {
    ctx.beginPath();
    if (look.hair === 'espetado') { ctx.moveTo(-52, -36); for (let i = 0; i <= 6; i++) { const x = -52 + i * 17.3; ctx.lineTo(x, i % 2 ? -100 : -66); } ctx.lineTo(52, -36); ctx.quadraticCurveTo(0, -56, -52, -36); }
    else { ctx.moveTo(-52, -30); ctx.quadraticCurveTo(-56, -92, 0, -86); ctx.quadraticCurveTo(56, -92, 52, -30); ctx.quadraticCurveTo(20, -58, -10, -46); ctx.quadraticCurveTo(-30, -40, -52, -30); }
    ctx.fill(); ctx.stroke();
  }
  // acessórios
  if (look.accessory === 'bone') { ctx.fillStyle = outfit.color; ctx.beginPath(); ctx.arc(0, -56, 46, Math.PI, 0); ctx.fill(); ctx.stroke(); C.roundRect(ctx, -4, -62, 70, 12, 6); ctx.fill(); ctx.stroke(); }
  if (look.accessory === 'gorro') { ctx.fillStyle = outfit.accent; ctx.beginPath(); ctx.arc(0, -60, 48, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = outfit.color; ctx.beginPath(); ctx.arc(0, -112, 12, 0, Math.PI * 2); ctx.fill(); }
  if (look.accessory === 'chapeu') { ctx.fillStyle = '#7c5a3a'; ctx.beginPath(); ctx.ellipse(0, -66, 80, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); C.roundRect(ctx, -40, -110, 80, 48, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = outfit.accent; ctx.fillRect(-40, -76, 80, 8); }
  if (look.accessory === 'coroa') { ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.moveTo(-36, -76); ctx.lineTo(-36, -112); ctx.lineTo(-18, -92); ctx.lineTo(0, -118); ctx.lineTo(18, -92); ctx.lineTo(36, -112); ctx.lineTo(36, -76); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (look.accessory === 'oculos') { ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-18, -26, 14, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(18, -26, 14, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(4, -26); ctx.stroke(); }
  ctx.restore();
}

async function trainerCard(t, { party = [], arts = {}, avatarName } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 600);
  const theme = THEMES.find(x => x.id === t.look?.theme) || THEMES[0];
  C.background(ctx, W, H, theme.colors);
  C.frame(ctx, W, H, 'CARTÃO DE TREINADOR');
  C.panel(ctx, 34, 86, 300, 490, { glow: true });
  const rg = ctx.createRadialGradient(184, 280, 10, 184, 280, 170);
  rg.addColorStop(0, 'rgba(196,181,253,0.35)'); rg.addColorStop(1, 'rgba(196,181,253,0)');
  ctx.fillStyle = rg; ctx.fillRect(40, 100, 290, 340);
  drawTrainer(ctx, 184, 270, 1.15, t.look || {});
  C.text(ctx, strip(avatarName || t.name), 184, 488, { size: 24, family: THEME.fontTitle, align: 'center', max: 270 });
  const ttl = TITLES.find(x => x.id === t.look?.title) || TITLES[0];
  C.text(ctx, ttl.name, 184, 516, { size: 15, weight: 800, align: 'center', color: theme.accent });
  if (t.bio) C.wrap(ctx, t.bio, 56, 544, 256, 18, { size: 13, maxLines: 2, color: THEME.muted });

  C.panel(ctx, 352, 86, 614, 172, { label: 'Estatísticas' });
  const s = t.stats || {};
  const cells = [
    ['coins', 'Moedas', fmt(t.money)], ['book-open', 'Códex', `${t.codex?.caught?.length || 0}/${Object.keys(SPECIES).length}`],
    ['circle-dot', 'Capturas', fmt(s.captures)], ['swords', 'Vitórias', fmt(s.battlesWon)],
    ['trophy', 'PvP', `${s.pvpWins || 0}V / ${s.pvpLosses || 0}D`], ['compass', 'Explorações', fmt((s.explorations || 0) + (s.expeditions || 0))],
    ['sparkles', 'Brilhantes', fmt(s.shinies)], ['egg', 'Ovos chocados', fmt(s.eggsHatched)]
  ];
  for (let i = 0; i < cells.length; i++) {
    const col = i % 4; const row = Math.floor(i / 4);
    const x = 372 + col * 148; const y = 132 + row * 62;
    await C.drawIcon(ctx, cells[i][0], x, y - 4, 22, ['coins', 'trophy', 'sparkles'].includes(cells[i][0]) ? THEME.gold : theme.accent);
    C.text(ctx, cells[i][1].toUpperCase(), x + 30, y + 8, { size: 11, weight: 900, color: THEME.muted, family: THEME.fontTitle });
    C.text(ctx, cells[i][2], x + 30, y + 32, { size: 18, weight: 900, max: 112 });
  }
  C.panel(ctx, 352, 270, 614, 110, { label: 'Insígnias' });
  for (let i = 0; i < 8; i++) {
    const a = ARENAS[i]; const has = t.badges?.includes(a.id);
    const x = 380 + i * 72; const y = 304;
    ctx.beginPath(); ctx.arc(x + 26, y + 30, 26, 0, Math.PI * 2);
    ctx.fillStyle = has ? THEME.purpleDeep : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = has ? THEME.gold : 'rgba(255,255,255,0.2)'; ctx.lineWidth = has ? 3 : 2; ctx.stroke();
    await C.drawIcon(ctx, ICONS[`t_${a.type}`], x + 12, y + 16, 28, has ? '#fff' : 'rgba(255,255,255,0.25)');
  }
  if (t.leagueWins) await C.pill(ctx, 820, 278, `Campeão ×${t.leagueWins}`, 'crown', { h: 24 });
  C.panel(ctx, 352, 392, 614, 184, { label: 'Equipe' });
  for (let i = 0; i < 6; i++) {
    const x = 370 + i * 98; const y = 418;
    C.roundRect(ctx, x, y, 88, 120, 12); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    const c = party[i];
    if (!c) continue;
    if (c.isEgg) { await C.drawIcon(ctx, 'egg', x + 20, y + 16, 48, '#fff'); continue; }
    await C.sprite(ctx, c.speciesId, x + 8, y + 6, 72, { shiny: c.shiny, art: arts[c.speciesId], glow: false });
    C.text(ctx, `Nv. ${c.level}`, x + 44, y + 98, { size: 13, weight: 900, align: 'center' });
    C.text(ctx, nameOf(c), x + 44, y + 114, { size: 11, weight: 800, align: 'center', color: THEME.muted, max: 82 });
  }
  return C.encode(canvas);
}

// Prévia de personalização (só o avatar)
async function avatarPreview(look) {
  const { canvas, ctx, W, H } = C.make(420, 460);
  const theme = THEMES.find(x => x.id === look.theme) || THEMES[0];
  C.background(ctx, W, H, theme.colors);
  C.frame(ctx, W, H, 'VISUAL');
  drawTrainer(ctx, 210, 250, 1.2, look);
  return C.encode(canvas);
}

// ── Ovo chocando / genérico ──
async function messageCard(heading, lines, { icon = 'sparkles', speciesId, shiny, art } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 380);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, heading);
  if (speciesId) await C.portrait(ctx, 60, 96, 250, speciesId, { shiny, art });
  else await C.drawIcon(ctx, icon, 110, 130, 150, '#fff');
  lines.forEach((l, i) => C.text(ctx, strip(l), 360, 160 + i * 42, { size: i === 0 ? 30 : 19, family: i === 0 ? THEME.fontTitle : THEME.fontBody, weight: i === 0 ? 700 : 800, color: i === 0 ? '#fff' : THEME.muted, max: 590 }));
  return C.encode(canvas);
}

module.exports = { creatureCard, battleScene, spawnCard, expeditionCard, evolutionCard, codexCard, teamCard, trainerCard, avatarPreview, messageCard, drawTrainer, xpProgress };
