'use strict';
// Cartões adicionais: caixa, troca, arena/liga, mapa de exploração, criadouro e loja.
const C = require('./canvas');
const { THEME } = require('./theme');
const { drawTrainer } = require('./cards');
const { SPECIES, RARITY } = require('../data/species');
const { ITEMS } = require('../data/items');
const { ZONES } = require('../data/world');
const { ICONS, ITEM_ICON, strip } = require('../util/emojis');

const nameOf = c => c.nickname || SPECIES[c.speciesId]?.name || 'Ovo';
const fmt = n => Number(n || 0).toLocaleString('pt-BR');

// ── Caixa de armazenamento (grade 6×5) ──
async function boxCard(list, { page = 0, pages = 1, total = 0, title = 'CAIXA', arts = {} } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 700);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, `${strip(title).toUpperCase()}  •  ${page + 1}/${Math.max(1, pages)}`);
  const cols = 6; const cell = 150; const gap = 8;
  const ox = (W - (cols * cell + (cols - 1) * gap)) / 2;
  for (let i = 0; i < 30; i++) {
    const col = i % cols; const row = Math.floor(i / cols);
    const x = ox + col * (cell + gap); const y = 86 + row * 116;
    C.roundRect(ctx, x, y, cell, 108, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(167,139,250,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    const c = list[i];
    if (!c) continue;
    if (c.isEgg) { await C.drawIcon(ctx, 'egg', x + 51, y + 18, 48, '#fff'); C.text(ctx, 'Ovo', x + cell / 2, y + 96, { size: 12, weight: 800, align: 'center', color: THEME.muted }); continue; }
    await C.sprite(ctx, c.speciesId, x + 6, y + 10, 72, { shiny: c.shiny, art: arts[c.speciesId], glow: false });
    C.text(ctx, `Nv. ${c.level}`, x + 112, y + 34, { size: 15, weight: 900, align: 'center' });
    if (c.favorite) await C.drawIcon(ctx, 'star', x + 100, y + 44, 22, THEME.gold);
    if (c.shiny) await C.drawIcon(ctx, 'sparkles', x + 124, y + 44, 20, THEME.goldSoft);
    C.text(ctx, nameOf(c), x + cell / 2, y + 98, { size: 12, weight: 800, align: 'center', color: THEME.muted, max: cell - 12 });
  }
  C.text(ctx, `${fmt(total)} primais armazenados`, W / 2, H - 30, { size: 14, weight: 800, align: 'center', color: THEME.purpleSoft });
  return C.encode(canvas);
}

// ── Troca entre jogadores ──
async function tradeCard(a, b, { arts = {} } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 470);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'TROCA DE PRIMAIS');
  for (const [side, x] of [[a, 40], [b, 600]]) {
    C.panel(ctx, x, 86, 360, 350, { glow: true });
    C.text(ctx, strip(side.name || 'Treinador'), x + 180, 120, { size: 20, family: THEME.fontTitle, align: 'center', max: 330 });
    const c = side.creature;
    if (c) {
      await C.portrait(ctx, x + 90, 140, 180, c.speciesId, { shiny: c.shiny, art: arts[c.speciesId] });
      C.text(ctx, nameOf(c), x + 180, 350, { size: 18, weight: 900, align: 'center', max: 330 });
      C.text(ctx, `Nv. ${c.level} • ${SPECIES[c.speciesId].name} • ${RARITY[SPECIES[c.speciesId].rarity].name}`, x + 180, 374, { size: 14, weight: 800, align: 'center', color: THEME.muted, max: 330 });
    } else {
      await C.drawIcon(ctx, 'circle-help', x + 130, 170, 100, 'rgba(196,181,253,0.45)');
      C.text(ctx, 'Nenhum primal escolhido', x + 180, 350, { size: 16, weight: 800, align: 'center', color: THEME.dim });
    }
    if (side.money) C.text(ctx, `+ ${fmt(side.money)} moedas`, x + 180, 402, { size: 16, weight: 900, align: 'center', color: THEME.gold });
    if (side.confirmed) await C.pill(ctx, x + 124, 412, 'Confirmado', 'circle-check', { h: 24, color: THEME.purpleDeep });
  }
  await C.drawIcon(ctx, 'repeat', 450, 210, 100, THEME.gold);
  return C.encode(canvas);
}

// ── Líder de arena / liga ──
const LEADER_LOOK = {
  terra: { skin: 'morena', hair: 'careca', hairColor: 'preto', outfit: 'floresta', accessory: 'chapeu' },
  mare: { skin: 'clara', hair: 'longo', hairColor: 'azul', outfit: 'neve', accessory: 'nenhum' },
  raio: { skin: 'media', hair: 'espetado', hairColor: 'loiro', outfit: 'real', accessory: 'oculos' },
  flora: { skin: 'escura', hair: 'cacheado', hairColor: 'verde', outfit: 'floresta', accessory: 'nenhum' },
  bruto: { skin: 'retinta', hair: 'curto', hairColor: 'preto', outfit: 'brasa', accessory: 'faixa' },
  espectro: { skin: 'clara', hair: 'longo', hairColor: 'branco', outfit: 'noturno', accessory: 'nenhum' },
  chama: { skin: 'morena', hair: 'espetado', hairColor: 'ruivo', outfit: 'brasa', accessory: 'nenhum' },
  gelo: { skin: 'clara', hair: 'rabo', hairColor: 'branco', outfit: 'neve', accessory: 'gorro' },
  sombra: { skin: 'media', hair: 'longo', hairColor: 'roxo', outfit: 'sombra', accessory: 'nenhum' },
  metal: { skin: 'escura', hair: 'curto', hairColor: 'castanho', outfit: 'noturno', accessory: 'oculos' },
  luz: { skin: 'clara', hair: 'cacheado', hairColor: 'loiro', outfit: 'neve', accessory: 'nenhum' },
  draco: { skin: 'morena', hair: 'espetado', hairColor: 'roxo', outfit: 'real', accessory: 'faixa' },
  neutro: { skin: 'media', hair: 'curto', hairColor: 'branco', outfit: 'real', accessory: 'coroa' }
};

async function leaderCard(leader, { heading, badgeWon = false, locked = false, arts = {}, step } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 520);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, heading || 'ARENA');
  C.panel(ctx, 34, 86, 300, 400, { glow: true });
  const rg = ctx.createRadialGradient(184, 260, 10, 184, 260, 160);
  rg.addColorStop(0, 'rgba(250,204,21,0.22)'); rg.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = rg; ctx.fillRect(40, 100, 290, 320);
  drawTrainer(ctx, 184, 250, 1.0, { ...(LEADER_LOOK[leader.type] || LEADER_LOOK.neutro), theme: 'real' });
  C.text(ctx, leader.leader.toUpperCase(), 184, 432, { size: 26, family: THEME.fontTitle, align: 'center', color: '#fff' });
  C.text(ctx, leader.title, 184, 458, { size: 15, weight: 800, align: 'center', color: THEME.gold });

  C.panel(ctx, 352, 86, 614, 110, { label: leader.badge ? `Insígnia: ${leader.badge}` : `Desafio ${step != null ? step + 1 : ''}` });
  C.wrap(ctx, `“${leader.quote}”`, 372, 140, 570, 24, { size: 17, color: '#fff', maxLines: 2 });
  await C.typePills(ctx, 372, 160, [leader.type]);
  if (badgeWon) await C.pill(ctx, 820, 98, 'Conquistada', 'medal', { h: 24, color: THEME.goldDeep });
  if (locked) await C.pill(ctx, 830, 98, 'Bloqueada', 'lock', { h: 24, color: '#3b0764' });

  C.panel(ctx, 352, 208, 614, 278, { label: 'Equipe do líder' });
  const n = leader.team.length;
  const cw = Math.min(110, Math.floor(574 / n) - 8);
  for (let i = 0; i < n; i++) {
    const [sid, lvl] = leader.team[i];
    const x = 372 + i * (cw + 8);
    C.roundRect(ctx, x, 244, cw, 220, 12); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    await C.sprite(ctx, sid, x + (cw - 90) / 2, 262, 90, { art: arts[sid], silhouette: locked, glow: !locked });
    C.text(ctx, locked ? '???' : SPECIES[sid].name, x + cw / 2, 384, { size: 13, weight: 900, align: 'center', max: cw - 8 });
    C.text(ctx, `Nv. ${lvl}`, x + cw / 2, 406, { size: 13, weight: 800, align: 'center', color: THEME.gold });
    if (!locked) await C.drawIcon(ctx, ICONS[`t_${SPECIES[sid].types[0]}`], x + cw / 2 - 11, 424, 22, THEME.purpleSoft);
  }
  C.text(ctx, `Prêmio: ${fmt(leader.money)} moedas`, 950, 478, { size: 13, weight: 900, align: 'right', color: THEME.goldSoft });
  return C.encode(canvas);
}

// ── Mapa de zonas ──
async function zonesCard(badges = 0, { title = 'MAPA DE PRIMALIS', selected, zones = ZONES.filter(z => z.region === 'r1') } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 560);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, title);
  const iconFor = { campos: 'sprout', floresta: 'trees', cavernas: 'gem', costa: 'waves', vulcao: 'flame', pico: 'mountain-snow', ruinas: 'landmark', ceu: 'zap', santuario: 'wand-sparkles',
    aurora: 'sunrise', manguezal: 'trees', dunas: 'mountain', selva: 'leaf', pantano: 'biohazard', abismo: 'droplet', cidadela: 'cog', prismas: 'gem', ninho: 'sparkles' };
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const col = i % 3; const row = Math.floor(i / 3);
    const x = 40 + col * 312; const y = 88 + row * 150;
    const open = badges >= z.badges;
    ctx.save();
    if (z.id === selected) { ctx.shadowColor = THEME.gold; ctx.shadowBlur = 18; }
    C.roundRect(ctx, x, y, 296, 138, 14);
    const g = ctx.createLinearGradient(x, y, x + 296, y + 138);
    g.addColorStop(0, open ? '#2e1065' : '#120826'); g.addColorStop(1, open ? '#4c1d95' : '#1b0d33');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    if (open) { // um toque da cor da zona, sem fugir do roxo
      ctx.save(); C.roundRect(ctx, x, y, 296, 138, 14); ctx.clip();
      const tint = ctx.createLinearGradient(x, y, x + 296, y);
      tint.addColorStop(0, z.colors[1]); tint.addColorStop(0.6, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45; ctx.fillStyle = tint; ctx.fillRect(x, y, 296, 138); ctx.restore();
    }
    C.roundRect(ctx, x, y, 296, 138, 14);
    ctx.strokeStyle = z.id === selected ? THEME.gold : open ? THEME.panelBorder : 'rgba(255,255,255,0.12)'; ctx.lineWidth = z.id === selected ? 3 : 1.5; ctx.stroke();
    await C.drawIcon(ctx, open ? iconFor[z.id] || 'map' : 'lock', x + 18, y + 20, 40, open ? '#fff' : 'rgba(255,255,255,0.35)');
    C.text(ctx, z.name, x + 70, y + 46, { size: 18, family: THEME.fontTitle, color: open ? '#fff' : THEME.dim, max: 214 });
    C.text(ctx, `Nv. ${z.levels[0]}–${z.levels[1]}`, x + 70, y + 70, { size: 14, weight: 900, color: open ? THEME.gold : THEME.dim });
    if (open) C.wrap(ctx, z.desc, x + 18, y + 98, 262, 18, { size: 12, maxLines: 2, color: THEME.muted });
    else C.text(ctx, `Requer ${z.badges} insígnia(s)`, x + 18, y + 108, { size: 13, weight: 800, color: THEME.dim });
  }
  return C.encode(canvas);
}

// ── Criadouro ──
async function daycareCard(parents, { eggReady = false, compatible = null, arts = {} } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 440);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'CRIADOURO PRIMAL');
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? 50 : 650;
    C.panel(ctx, x, 90, 300, 310, { glow: !!parents[i] });
    const c = parents[i];
    if (!c) { await C.drawIcon(ctx, 'circle-dashed', x + 100, 150, 100, 'rgba(196,181,253,0.35)'); C.text(ctx, 'Vaga livre', x + 150, 300, { size: 18, weight: 800, align: 'center', color: THEME.dim }); continue; }
    await C.portrait(ctx, x + 60, 110, 180, c.speciesId, { shiny: c.shiny, art: arts[c.speciesId] });
    C.text(ctx, nameOf(c), x + 150, 330, { size: 19, family: THEME.fontTitle, align: 'center', max: 280 });
    C.text(ctx, `Nv. ${c.level} • ${c.gender === 'F' ? 'Fêmea' : c.gender === 'M' ? 'Macho' : 'Sem gênero'}`, x + 150, 356, { size: 14, weight: 800, align: 'center', color: THEME.muted });
  }
  const cx = 500;
  if (eggReady) {
    ctx.save(); ctx.shadowColor = THEME.gold; ctx.shadowBlur = 30;
    await C.drawIcon(ctx, 'egg', cx - 60, 140, 120, THEME.gold);
    ctx.restore();
    C.text(ctx, 'Um ovo apareceu!', cx, 300, { size: 20, family: THEME.fontTitle, align: 'center', color: THEME.gold });
  } else {
    await C.drawIcon(ctx, compatible ? 'heart' : 'heart-crack', cx - 50, 150, 100, compatible ? '#f5d0fe' : 'rgba(255,255,255,0.3)');
    C.text(ctx, compatible == null ? 'Deixe dois primais' : compatible ? 'Eles se dão bem!' : 'Não são compatíveis', cx, 300, { size: 18, weight: 900, align: 'center', color: compatible ? '#fff' : THEME.muted });
  }
  return C.encode(canvas);
}

// ── Vitrine da loja ──
async function shopCard(items, { title = 'LOJA', money = 0, mode = 'buy', counts = {}, prices = {}, tags = {} } = {}) {
  const rows = Math.max(1, Math.ceil(items.length / 2));
  const { canvas, ctx, W, H } = C.make(1000, 120 + rows * 74 + 30);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, title);
  for (let i = 0; i < items.length; i++) {
    const it = ITEMS[items[i]];
    const col = i % 2; const row = Math.floor(i / 2);
    const x = 40 + col * 466; const y = 90 + row * 74;
    C.roundRect(ctx, x, y, 454, 64, 12); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(167,139,250,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    C.roundRect(ctx, x + 10, y + 10, 44, 44, 10); ctx.fillStyle = THEME.purpleDeep; ctx.fill();
    await C.drawIcon(ctx, ICONS[ITEM_ICON[it.id]] || 'package', x + 20, y + 20, 24, '#fff');
    C.text(ctx, it.name, x + 66, y + 28, { size: 17, weight: 900, max: 250 });
    C.text(ctx, it.desc, x + 66, y + 50, { size: 12, weight: 700, color: THEME.muted, max: 260 });
    const right = mode === 'bag' ? `×${fmt(counts[it.id] || 0)}` : `${fmt(prices[it.id] ?? (mode === 'sell' ? it.sell : it.price))}`;
    C.text(ctx, right, x + 440, y + (tags[it.id] ? 48 : 40), { size: 18, weight: 900, align: 'right', color: THEME.gold });
    if (tags[it.id]) C.text(ctx, tags[it.id], x + 440, y + 24, { size: 12, weight: 900, align: 'right', color: THEME.goldSoft });
  }
  C.text(ctx, `Saldo: ${fmt(money)} moedas`, W - 40, H - 22, { size: 14, weight: 900, align: 'right', color: THEME.goldSoft });
  return C.encode(canvas);
}

// ── Torre Primal ──
async function towerCard({ floor = 1, best = 0, level = 1, size = 1, boss = false } = {}) {
  const { canvas, ctx, W, H } = C.make(1000, 460);
  C.background(ctx, W, H);
  C.frame(ctx, W, H, 'TORRE PRIMAL');
  // torre: andares empilhados, o atual destacado em dourado
  const first = Math.max(1, floor - 3);
  const floors = Array.from({ length: 7 }, (_, n) => first + n);
  const baseY = 420; const fh = 44;
  for (let n = 0; n < floors.length; n++) {
    const f = floors[n];
    const w = 330 - n * 22; const x = 230 - w / 2; const y = baseY - (n + 1) * fh;
    const cur = f === floor; const done = f < floor; const rec = f === best;
    C.roundRect(ctx, x, y + 3, w, fh - 6, 10);
    ctx.fillStyle = cur ? THEME.purple : done ? THEME.purpleDeep : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = cur ? THEME.gold : f % 10 === 0 ? THEME.goldDeep : 'rgba(167,139,250,0.45)'; ctx.lineWidth = cur ? 3 : 1.5; ctx.stroke();
    C.text(ctx, `ANDAR ${f}`, x + 18, y + 29, { size: 15, weight: 900, color: cur ? '#fff' : done ? THEME.purpleSoft : THEME.dim, family: THEME.fontTitle });
    if (f % 10 === 0) await C.drawIcon(ctx, 'crown', x + w - 40, y + 10, 22, cur ? THEME.gold : THEME.goldDeep);
    else if (done) await C.drawIcon(ctx, 'circle-check', x + w - 38, y + 11, 20, THEME.purpleSoft);
    if (rec && !cur) await C.drawIcon(ctx, 'star', x + w - (f % 10 === 0 ? 66 : 64), y + 11, 20, THEME.gold);
  }
  // topo
  ctx.beginPath(); ctx.moveTo(230 - 80, baseY - 7 * fh); ctx.lineTo(230, baseY - 7 * fh - 40); ctx.lineTo(230 + 80, baseY - 7 * fh); ctx.closePath();
  ctx.fillStyle = THEME.purpleDeep; ctx.fill(); ctx.strokeStyle = THEME.gold; ctx.lineWidth = 2; ctx.stroke();
  // painel de informações
  C.panel(ctx, 450, 92, 514, 330, { glow: true, label: boss ? 'Andar do Guardião' : 'Próximo andar' });
  C.text(ctx, String(floor), 480, 200, { size: 92, weight: 900, color: boss ? THEME.gold : '#fff', family: THEME.fontTitle });
  ctx.font = C.font(92, 900, THEME.fontTitle);
  const nx = 480 + ctx.measureText(String(floor)).width + 24;
  C.text(ctx, boss ? 'GUARDIÃO' : 'DESAFIANTE', nx, 160, { size: 18, weight: 900, color: THEME.purpleSoft, family: THEME.fontTitle });
  C.text(ctx, `${size} primal(is) • Nv. ${level}`, nx, 192, { size: 20, weight: 900 });
  const rows = [['trophy', 'Recorde', best ? `Andar ${best}` : 'Nenhum ainda', true], ['swords', 'Nível dos oponentes', `${level}`], ['users', 'Tamanho do time', `${size}`]];
  for (let n = 0; n < rows.length; n++) {
    const [icon, label, value, gold] = rows[n];
    const y = 250 + n * 52;
    await C.drawIcon(ctx, icon, 480, y - 18, 24, gold ? THEME.gold : THEME.purpleSoft);
    C.text(ctx, label, 516, y, { size: 16, weight: 800, color: THEME.muted });
    C.text(ctx, value, 940, y, { size: 18, weight: 900, align: 'right', color: gold ? THEME.goldSoft : '#fff' });
  }
  C.bar(ctx, 480, 396, 456, 10, best ? Math.min(1, (floor - 1) / Math.max(best, 1)) : 0, { colors: [THEME.goldDeep, THEME.gold] });
  return C.encode(canvas);
}

module.exports = require('./limit').limited({ boxCard, tradeCard, leaderCard, zonesCard, daycareCard, shopCard, towerCard, LEADER_LOOK });
