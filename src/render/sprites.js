'use strict';
// Arte das espécies. Ordem de prioridade:
// 1) assets/primais/<especie>.png (arte própria enviada no repositório)
// 2) URL configurada no /painel (arte por servidor)
// 3) sprite base em assets/sprites (Twemoji, CC-BY 4.0)
const fs = require('node:fs');
const path = require('node:path');
const { loadImage } = require('@napi-rs/canvas');
const { SPECIES } = require('../data/species');

// SVG renderizado em alta resolução (evita serrilhado ao ampliar)
const svgBuffer = file => Buffer.from(fs.readFileSync(file, 'utf8').replace('<svg ', '<svg width="512" height="512" '));

const ROOT = path.join(__dirname, '..', '..', 'assets');
const cache = new Map();

function emojiCode(emoji) {
  const cps = [...emoji].map(c => c.codePointAt(0).toString(16));
  const hasZwj = cps.includes('200d');
  return cps.filter(c => hasZwj || c !== 'fe0f').join('-');
}

async function fromUrl(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return loadImage(Buffer.from(await res.arrayBuffer()));
}

async function speciesImage(speciesId, customUrl) {
  const key = `${speciesId}|${customUrl || ''}`;
  if (cache.has(key)) return cache.get(key);
  let img = null;
  for (const ext of ['png', 'webp', 'jpg']) {
    const local = path.join(ROOT, 'primais', `${speciesId}.${ext}`);
    if (!img && fs.existsSync(local)) img = await loadImage(local).catch(() => null);
  }
  if (!img && customUrl) img = await fromUrl(customUrl).catch(() => null);
  if (!img) {
    const sp = SPECIES[speciesId];
    const file = sp && path.join(ROOT, 'sprites', `${emojiCode(sp.emoji)}.svg`);
    if (file && fs.existsSync(file)) img = await loadImage(svgBuffer(file)).catch(() => null);
  }
  cache.set(key, img);
  return img;
}

async function emojiImage(emoji) {
  const key = `emoji|${emoji}`;
  if (cache.has(key)) return cache.get(key);
  const file = path.join(ROOT, 'sprites', `${emojiCode(emoji)}.svg`);
  const img = fs.existsSync(file) ? await loadImage(svgBuffer(file)).catch(() => null) : null;
  cache.set(key, img);
  return img;
}

const clearArtCache = () => { for (const k of cache.keys()) if (k.includes('|http')) cache.delete(k); };

module.exports = { emojiCode, speciesImage, emojiImage, clearArtCache };
