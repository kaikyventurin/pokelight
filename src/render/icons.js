'use strict';
// Gera os emojis personalizados do bot: quadrado roxo arredondado com ícone branco (Lucide, licença ISC).
const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { THEME } = require('./theme');

const ICON_DIR = path.join(__dirname, '..', '..', 'assets', 'icons');
const svgCache = new Map();

function iconSvg(name, color = '#ffffff', size = 24, strokeWidth = 2.25) {
  const key = `${name}|${color}|${size}|${strokeWidth}`;
  if (svgCache.has(key)) return svgCache.get(key);
  const file = path.join(ICON_DIR, `${name}.svg`);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, 'utf8').replace(/<!--.*?-->/gs, '');
  const svg = raw
    .replace(/currentColor/g, color)
    .replace(/width="24"/, `width="${size}"`)
    .replace(/height="24"/, `height="${size}"`)
    .replace(/stroke-width="2"/, `stroke-width="${strokeWidth}"`);
  const buf = Buffer.from(svg);
  svgCache.set(key, buf);
  return buf;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// PNG 128×128 para emoji de aplicativo
async function renderEmoji(name, { bg = [THEME.purple, THEME.purpleDeep] } = {}) {
  const S = 128;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, bg[0]);
  g.addColorStop(1, bg[1]);
  roundRect(ctx, 4, 4, S - 8, S - 8, 30);
  ctx.fillStyle = g;
  ctx.fill();
  // brilho sutil no topo
  const shine = ctx.createLinearGradient(0, 4, 0, S / 2);
  shine.addColorStop(0, 'rgba(255,255,255,0.18)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  roundRect(ctx, 4, 4, S - 8, S / 2, 30);
  ctx.fillStyle = shine;
  ctx.fill();
  const svg = iconSvg(name, '#ffffff', 72, 2.25);
  if (svg) {
    const img = await loadImage(svg);
    ctx.drawImage(img, (S - 72) / 2, (S - 72) / 2, 72, 72);
  }
  return canvas.encode('png');
}

// Desenha um ícone branco (ou colorido) diretamente num canvas
const imgCache = new Map();
async function drawIcon(ctx, name, x, y, size, color = '#ffffff') {
  const key = `${name}|${color}|${size}`;
  let img = imgCache.get(key);
  if (!img) {
    const svg = iconSvg(name, color, Math.round(size), 2.25);
    if (!svg) return;
    img = await loadImage(svg);
    imgCache.set(key, img);
  }
  ctx.drawImage(img, x, y, size, size);
}

const hasIcon = name => fs.existsSync(path.join(ICON_DIR, `${name}.svg`));

module.exports = { renderEmoji, drawIcon, iconSvg, roundRect, hasIcon };
