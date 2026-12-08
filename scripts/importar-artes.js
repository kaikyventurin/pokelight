'use strict';
// Importa as artes geradas no Gemini: cada imagem em assets/gemini/NN.png traz uma família inteira
// (estágios lado a lado, do menor para o maior, em fundo branco). O script remove o fundo, separa cada
// estágio pelas faixas vazias entre eles e salva assets/primais/<id>.png (512×512, fundo transparente).
//   npm run artes            importa tudo o que estiver em assets/gemini
//   npm run artes -- 7 12    importa só as famílias 7 e 12
//   npm run artes -- lista   mostra a numeração das famílias
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { SPECIES, ORDER, baseForm } = require('../src/data/species');

const ROOT = path.join(__dirname, '..');
const IN = path.join(ROOT, 'assets', 'gemini');
const OUT = path.join(ROOT, 'assets', 'primais');
const SIZE = 512;
const MARGIN = 18;

// famílias na ordem do Códex (a mesma numeração da página de prompts)
function families() {
  const map = new Map();
  for (const id of ORDER) {
    const b = baseForm(id);
    if (!map.has(b)) map.set(b, []);
    map.get(b).push(id);
  }
  return [...map.values()];
}

function findFile(n) {
  const names = [String(n).padStart(2, '0'), String(n)];
  for (const name of names) for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const f = path.join(IN, `${name}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

// Fundo: tudo que for quase branco e estiver ligado às bordas da imagem. Partes brancas internas
// (barriga, olhos, nuvens) continuam, porque não tocam a borda. A borda do recorte fica suave.
function removeBackground(img) {
  const { width: W, height: H } = img;
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, W, H);
  const px = data.data;
  const dist = i => Math.max(255 - px[i], 255 - px[i + 1], 255 - px[i + 2]);
  const HARD = 26;
  const SOFT = 70;
  const bg = new Uint8Array(W * H);
  const stack = [];
  const push = p => { if (!bg[p] && dist(p * 4) <= HARD) { bg[p] = 1; stack.push(p); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % W;
    if (x > 0) push(p - 1);
    if (x < W - 1) push(p + 1);
    if (p >= W) push(p - W);
    if (p < W * (H - 1)) push(p + W);
  }
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (bg[p]) { px[i + 3] = 0; continue; }
    const x = p % W;
    const edge = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (p >= W && bg[p - W]) || (p < W * (H - 1) && bg[p + W]);
    if (edge) {
      const d = dist(i);
      if (d < SOFT) px[i + 3] = Math.round(255 * Math.max(0, (d - HARD) / (SOFT - HARD)));
    }
  }
  ctx.putImageData(data, 0, 0);
  return { cv, px, W, H };
}

// Separa os estágios pelas colunas vazias. Se houver mais faixas que estágios (chamas, brilhos soltos),
// junta as faixas separadas pelos menores vãos; se houver menos (personagens encostados), divide a maior.
function splitColumns(px, W, H, n) {
  const col = new Array(W).fill(0);
  for (let x = 0; x < W; x++) {
    let c = 0;
    for (let y = 0; y < H; y++) if (px[(y * W + x) * 4 + 3] > 60) c++;
    col[x] = c;
  }
  const minFill = Math.max(2, H * 0.004);
  let runs = [];
  let start = -1;
  for (let x = 0; x <= W; x++) {
    const on = x < W && col[x] >= minFill;
    if (on && start < 0) start = x;
    if (!on && start >= 0) { runs.push([start, x - 1]); start = -1; }
  }
  const mass = r => col.slice(r[0], r[1] + 1).reduce((a, b) => a + b, 0);
  const total = runs.reduce((a, r) => a + mass(r), 0);
  runs = runs.filter(r => mass(r) > total * 0.004);
  while (runs.length > n) {
    let best = 0;
    for (let k = 1; k < runs.length - 1; k++) if (runs[k + 1][0] - runs[k][1] < runs[best + 1][0] - runs[best][1]) best = k;
    runs.splice(best, 2, [runs[best][0], runs[best + 1][1]]);
  }
  while (runs.length < n && runs.length) {
    let k = 0;
    for (let j = 1; j < runs.length; j++) if (runs[j][1] - runs[j][0] > runs[k][1] - runs[k][0]) k = j;
    const [a, b] = runs[k];
    let cut = Math.round((a + b) / 2);
    let low = Infinity;
    for (let x = Math.round(a + (b - a) * 0.3); x <= Math.round(a + (b - a) * 0.7); x++) if (col[x] < low) { low = col[x]; cut = x; }
    runs.splice(k, 1, [a, cut], [cut + 1, b]);
  }
  return runs;
}

function cropTo512(cv, px, W, H, [x0, x1]) {
  let y0 = H;
  let y1 = -1;
  for (let y = 0; y < H; y++) for (let x = x0; x <= x1; x++) if (px[(y * W + x) * 4 + 3] > 60) { if (y < y0) y0 = y; if (y > y1) y1 = y; break; }
  if (y1 < 0) return null;
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const s = (SIZE - MARGIN * 2) / Math.max(w, h);
  const out = createCanvas(SIZE, SIZE);
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  const dw = w * s;
  const dh = h * s;
  o.drawImage(cv, x0, y0, w, h, (SIZE - dw) / 2, SIZE - MARGIN - dh, dw, dh);
  return out.toBuffer('image/png');
}

async function main() {
  const fams = families();
  const args = process.argv.slice(2);
  if (args[0] === 'lista') {
    fams.forEach((f, k) => console.log(`${String(k + 1).padStart(2, '0')}  ${f.map(id => `${SPECIES[id].name} (${id})`).join(' → ')}`));
    return;
  }
  if (!fs.existsSync(IN)) fs.mkdirSync(IN, { recursive: true });
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  const only = args.map(Number).filter(Boolean);
  let done = 0;
  const missing = [];
  for (let k = 0; k < fams.length; k++) {
    const n = k + 1;
    if (only.length && !only.includes(n)) continue;
    const file = findFile(n);
    if (!file) { missing.push(n); continue; }
    const fam = fams[k];
    const { cv, px, W, H } = removeBackground(await loadImage(fs.readFileSync(file)));
    const runs = splitColumns(px, W, H, fam.length);
    if (runs.length !== fam.length) { console.log(`#${n}: não encontrei ${fam.length} figuras separadas em ${path.basename(file)}`); continue; }
    fam.forEach((id, j) => {
      const png = cropTo512(cv, px, W, H, runs[j]);
      if (png) fs.writeFileSync(path.join(OUT, `${id}.png`), png);
    });
    console.log(`#${n}: ${fam.map(id => SPECIES[id].name).join(', ')}`);
    done++;
  }
  console.log(`\n${done} família(s) importada(s) para assets/primais.`);
  if (missing.length && !only.length) console.log(`Ainda faltam: ${missing.map(n => String(n).padStart(2, '0')).join(', ')}`);
}

main().catch(err => { console.error(err); process.exit(1); });
