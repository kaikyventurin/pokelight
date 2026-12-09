'use strict';
// Arte das espécies. Ordem de prioridade:
// 1) assets/primais/<especie>.png (arte própria enviada no repositório)
// 2) URL configurada no /painel (arte por servidor)
// 3) arte vetorial desenhada pelo próprio bot (src/render/art), uma para cada espécie e evolução
const fs = require('node:fs');
const path = require('node:path');
const { loadImage } = require('@napi-rs/canvas');
const { renderSpecies } = require('./art');

// SVG renderizado em alta resolução (evita serrilhado ao ampliar)
const svgBuffer = file => Buffer.from(fs.readFileSync(file, 'utf8').replace('<svg ', '<svg width="512" height="512" '));

const ROOT = path.join(__dirname, '..', '..', 'assets');
// Cache das artes já decodificadas. Cada arte ocupa ~1 MB de memória, então o cache tem limite
// (as menos usadas recentemente saem primeiro): sem isso o bot passava dos 512 MB da hospedagem e caía.
const MAX_CACHE = Number(process.env.ART_CACHE || 24);
const cache = new Map();
const cacheGet = key => {
  if (!cache.has(key)) return undefined;
  const v = cache.get(key);
  cache.delete(key); cache.set(key, v);
  return v;
};
const cacheSet = (key, v) => {
  cache.set(key, v);
  while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
};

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
  const hit = cacheGet(key);
  if (hit !== undefined) return hit;
  let img = null;
  for (const ext of ['png', 'webp', 'jpg']) {
    const local = path.join(ROOT, 'primais', `${speciesId}.${ext}`);
    if (!img && fs.existsSync(local)) img = await loadImage(local).catch(() => null);
  }
  if (!img && customUrl) img = await fromUrl(customUrl).catch(() => null);
  if (!img) {
    const png = renderSpecies(speciesId);
    if (png) img = await loadImage(png).catch(() => null);
  }
  cacheSet(key, img);
  return img;
}

async function emojiImage(emoji) {
  const key = `emoji|${emoji}`;
  const hit = cacheGet(key);
  if (hit !== undefined) return hit;
  const file = path.join(ROOT, 'sprites', `${emojiCode(emoji)}.svg`);
  const img = fs.existsSync(file) ? await loadImage(svgBuffer(file)).catch(() => null) : null;
  cacheSet(key, img);
  return img;
}

const clearArtCache = () => { for (const k of cache.keys()) if (k.includes('|http')) cache.delete(k); };

const clearAllArt = () => cache.clear();

module.exports = { emojiCode, speciesImage, emojiImage, clearArtCache, clearAllArt };
