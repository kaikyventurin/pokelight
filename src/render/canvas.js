'use strict';
// Utilitários de desenho compartilhados pelos cartões.
const path = require('node:path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { THEME } = require('./theme');
const { drawIcon, roundRect } = require('./icons');
const { speciesImage } = require('./sprites');
const { ICONS } = require('../util/emojis');
const { TYPES } = require('../data/types');

let fontsReady = false;
function ensureFonts() {
  if (fontsReady) return;
  const dir = path.join(__dirname, '..', '..', 'assets', 'fonts');
  GlobalFonts.registerFromPath(path.join(dir, 'Cinzel.ttf'), 'Cinzel');
  GlobalFonts.registerFromPath(path.join(dir, 'Nunito.ttf'), 'Nunito');
  fontsReady = true;
}

function make(W, H) {
  ensureFonts();
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx, W, H };
}

const font = (size, weight = 700, family = THEME.fontBody) => `${weight} ${size}px ${family}`;
const title = (size, weight = 700) => font(size, weight, THEME.fontTitle);

function text(ctx, str, x, y, { size = 18, weight = 700, color = THEME.text, align = 'left', family, max, shadow = false } = {}) {
  ctx.font = font(size, weight, family || THEME.fontBody);
  ctx.textAlign = align;
  ctx.fillStyle = color;
  let s = String(str ?? '');
  if (max) while (s.length > 1 && ctx.measureText(s).width > max) s = s.slice(0, -2) + '…';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
  ctx.fillText(s, x, y);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.textAlign = 'left';
  return ctx.measureText(s).width;
}

function wrap(ctx, str, x, y, maxW, lineH, { size = 16, weight = 600, color = THEME.muted, maxLines = 4 } = {}) {
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  const words = String(str).split(/\s+/);
  let line = ''; let lines = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = w;
      if (lines >= maxLines) return lines;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

function background(ctx, W, H, colors = [THEME.purpleNight, THEME.purpleDark]) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, colors[0]);
  g.addColorStop(1, colors[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // véu roxo
  const r = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  r.addColorStop(0, 'rgba(139,92,246,0.22)');
  r.addColorStop(1, 'rgba(10,4,24,0.65)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  // partículas
  let seed = W * 7 + H;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(233,213,255,${0.05 + rnd() * 0.18})`;
    ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.8 + rnd() * 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function diamond(ctx, x, y, s, fill = THEME.purple) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = fill; ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

// Moldura ornamentada com placa de título
function frame(ctx, W, H, heading, { sub } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(139,92,246,0.8)'; ctx.shadowBlur = 18;
  roundRect(ctx, 10, 10, W - 20, H - 20, 22);
  ctx.strokeStyle = THEME.purple; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
  roundRect(ctx, 18, 18, W - 36, H - 36, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
  for (const [x, y] of [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]) diamond(ctx, x, y, 14, THEME.gold);
  if (heading) {
    ctx.font = title(26);
    const tw = Math.min(W - 160, ctx.measureText(heading).width + 90);
    const x = (W - tw) / 2;
    const g = ctx.createLinearGradient(x, 0, x + tw, 0);
    g.addColorStop(0, THEME.purpleDeep); g.addColorStop(0.5, THEME.purple); g.addColorStop(1, THEME.purpleDeep);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
    roundRect(ctx, x, 22, tw, 46, 14); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    roundRect(ctx, x, 22, tw, 46, 14); ctx.strokeStyle = THEME.gold; ctx.lineWidth = 2.5; ctx.stroke();
    diamond(ctx, x, 45, 10, THEME.gold); diamond(ctx, x + tw, 45, 10, THEME.gold);
    text(ctx, heading, W / 2, 55, { size: 26, family: THEME.fontTitle, align: 'center', color: '#fff', max: tw - 40 });
  }
  if (sub) text(ctx, sub, W / 2, 88, { size: 15, weight: 700, align: 'center', color: THEME.muted });
}

function panel(ctx, x, y, w, h, { label, glow = false, fill = THEME.panel } = {}) {
  ctx.save();
  if (glow) { ctx.shadowColor = 'rgba(139,92,246,0.55)'; ctx.shadowBlur = 14; }
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14); ctx.strokeStyle = THEME.panelBorder; ctx.lineWidth = 1.6; ctx.stroke();
  if (label) text(ctx, label.toUpperCase(), x + 16, y + 26, { size: 13, weight: 800, color: THEME.purpleSoft, family: THEME.fontTitle });
}

function bar(ctx, x, y, w, h, pct, { colors = [THEME.purpleDeep, THEME.purpleGlow], track = 'rgba(255,255,255,0.10)' } = {}) {
  pct = Math.max(0, Math.min(1, pct || 0));
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = track; ctx.fill();
  if (pct > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    roundRect(ctx, x, y, Math.max(h, w * pct), h, h / 2); ctx.fillStyle = g; ctx.fill();
    roundRect(ctx, x + 2, y + 1, Math.max(h, w * pct) - 4, h / 3, h / 6); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
  }
  roundRect(ctx, x, y, w, h, h / 2); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
}

const hpColors = pct => (pct > 0.5 ? ['#7c3aed', '#c4b5fd'] : pct > 0.2 ? ['#a855f7', '#f5d0fe'] : ['#db2777', '#f9a8d4']);

function meter(ctx, x, y, w, labelStr, valueStr, pct, colors) {
  text(ctx, labelStr.toUpperCase(), x, y, { size: 14, weight: 800, color: THEME.purpleSoft, family: THEME.fontTitle });
  text(ctx, valueStr, x + w, y, { size: 14, weight: 800, color: '#fff', align: 'right' });
  bar(ctx, x, y + 8, w, 12, pct, colors ? { colors } : undefined);
}

async function pill(ctx, x, y, label, icon, { h = 28, color = THEME.purpleDeep } = {}) {
  ctx.font = font(14, 800);
  const w = ctx.measureText(label).width + (icon ? 40 : 22);
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = color; ctx.fill();
  roundRect(ctx, x, y, w, h, h / 2); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  if (icon) await drawIcon(ctx, icon, x + 9, y + (h - 16) / 2, 16);
  text(ctx, label, x + (icon ? 30 : 11), y + h / 2 + 5, { size: 14, weight: 800, color: '#fff' });
  return w;
}

async function typePills(ctx, x, y, types, opts) {
  if (types.length > 2) return pill(ctx, x, y, 'Todos os elementos', ICONS.r_celestial, opts);
  let cx = x;
  for (const t of types) cx += (await pill(ctx, cx, y, TYPES[t].name, ICONS[`t_${t}`], opts)) + 8;
  return cx - x;
}

// Desenha a arte da espécie com brilho, sombra e filtro de "brilhante"
async function sprite(ctx, speciesId, x, y, size, { shiny = false, art, flip = false, fainted = false, silhouette = false, glow = true } = {}) {
  const img = await speciesImage(speciesId, art);
  ctx.save();
  if (glow && !silhouette) {
    const g = ctx.createRadialGradient(x + size / 2, y + size / 2, size * 0.1, x + size / 2, y + size / 2, size * 0.62);
    g.addColorStop(0, shiny ? 'rgba(250,232,255,0.45)' : 'rgba(167,139,250,0.35)');
    g.addColorStop(1, 'rgba(167,139,250,0)');
    ctx.fillStyle = g; ctx.fillRect(x - size * 0.2, y - size * 0.2, size * 1.4, size * 1.4);
  }
  if (img) {
    const filters = [];
    if (shiny) filters.push('hue-rotate(150deg) saturate(1.35)');
    if (fainted) filters.push('grayscale(1) brightness(0.6)');
    if (silhouette) filters.push('brightness(0)');
    ctx.filter = filters.join(' ') || 'none';
    if (fainted) ctx.globalAlpha = 0.45;
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
    if (flip) { ctx.translate(x + size, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, size, size); }
    else ctx.drawImage(img, x, y, size, size);
  } else {
    ctx.fillStyle = THEME.purpleGlow; ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (shiny && !silhouette) {
    await drawIcon(ctx, 'sparkles', x + size - 30, y + 2, 30, '#f5d0fe');
    await drawIcon(ctx, 'sparkle', x + 6, y + size - 30, 20, '#ffffff');
  }
}

// Retrato emoldurado (caixa com a arte)
async function portrait(ctx, x, y, size, speciesId, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(139,92,246,0.7)'; ctx.shadowBlur = 16;
  roundRect(ctx, x, y, size, size, 18);
  const g = ctx.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, '#2a1650'); g.addColorStop(1, '#120826');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, size, size, 18); ctx.strokeStyle = THEME.purple; ctx.lineWidth = 3; ctx.stroke();
  roundRect(ctx, x + 6, y + 6, size - 12, size - 12, 14); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
  const pad = size * 0.12;
  await sprite(ctx, speciesId, x + pad, y + pad, size - pad * 2, opts);
  if (opts.ribbon) {
    ctx.font = font(13, 900);
    const w = ctx.measureText(opts.ribbon).width + 24;
    roundRect(ctx, x + (size - w) / 2, y - 12, w, 24, 8); ctx.fillStyle = THEME.gold; ctx.fill();
    roundRect(ctx, x + (size - w) / 2, y - 12, w, 24, 8); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, opts.ribbon, x + size / 2, y + 5, { size: 13, weight: 900, color: THEME.purpleNight, align: 'center' });
  }
}

async function platform(ctx, cx, cy, rx, ry) {
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
  g.addColorStop(0, 'rgba(196,181,253,0.55)'); g.addColorStop(0.7, 'rgba(124,58,237,0.35)'); g.addColorStop(1, 'rgba(124,58,237,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.8, ry * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
}

const encode = canvas => canvas.encode('png');

module.exports = { make, font, title, text, wrap, background, frame, panel, bar, hpColors, meter, pill, typePills, sprite, portrait, platform, diamond, encode, roundRect, drawIcon, ensureFonts };
