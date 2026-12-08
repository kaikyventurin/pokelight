'use strict';
// Importa as artes geradas no Gemini para assets/primais/<id>.png (512×512 em WebP, fundo transparente).
// Formato principal: assets/gemini/folhaNN.png, uma folha com 3 famílias, uma por linha, cada linha com os
// estágios lado a lado (do menor para o maior) em fundo branco. A folha 1 traz as famílias 1 a 3, a 2 traz
// 4 a 6, e assim por diante. Também aceita assets/gemini/NN.png com uma família só (a família NN).
// O script remove o fundo, separa linhas e estágios pelas faixas vazias e recorta cada criatura.
//   npm run artes            importa tudo o que estiver em assets/gemini
//   npm run artes -- 7 12    importa só as famílias 7 e 12 (da folha ou do arquivo avulso)
//   npm run artes -- lista   mostra a numeração das famílias e das folhas
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { SPECIES, ORDER, baseForm } = require('../src/data/species');

const ROOT = path.join(__dirname, '..');
const IN = path.join(ROOT, 'assets', 'gemini');
const OUT = process.env.ARTES_OUT || path.join(ROOT, 'assets', 'primais');
const SIZE = 512;
const MARGIN = 18;
const PER_SHEET = 3;
// primais com partes de branco puro e chapado (neve) que a segunda regra de buracos apagaria
const KEEP_WHITE = new Set(['pinguinho']);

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

function findFile(n, prefix = '') {
  const names = [prefix + String(n).padStart(2, '0'), prefix + String(n)];
  for (const name of names) for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const f = path.join(IN, `${name}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

// Fundo: tudo que for quase branco e estiver ligado às bordas da imagem. Partes brancas internas
// (barriga, olhos, nuvens) continuam, porque não tocam a borda. A borda do recorte fica suave.
function removeBackground(img, { flatHoles = true } = {}) {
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
  // Buracos: fundo preso entre patas, asas ou teias. Só sai o que for branco quase puro e de bom tamanho,
  // para não apagar barrigas e nuvens brancas, que sempre têm sombreado.
  const HOLE = 7;
  const minHole = W * H * 0.0004;
  const seen = new Uint8Array(W * H);
  for (let s = 0; s < W * H; s++) {
    if (bg[s] || seen[s] || dist(s * 4) > HOLE) continue;
    const comp = [s];
    seen[s] = 1;
    for (let c = 0; c < comp.length; c++) {
      const p = comp[c];
      const x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= W * H || seen[q] || bg[q] || dist(q * 4) > HOLE) continue;
        seen[q] = 1;
        comp.push(q);
      }
    }
    if (comp.length < minHole) continue;
    // fundo preso termina num contorno escuro logo na borda; branco do corpo vai escurecendo aos poucos
    const inComp = new Set(comp);
    let edges = 0;
    let sharp = 0;
    for (const p of comp) {
      const x = p % W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = p + dx + dy * W;
        if (x + dx < 0 || x + dx >= W || q < 0 || q >= W * H || inComp.has(q)) continue;
        edges++;
        let peak = 0;
        for (let k = 1; k <= 5; k++) {
          const xx = x + dx * k;
          const r = p + (dx + dy * W) * k;
          if (xx < 0 || xx >= W || r < 0 || r >= W * H) break;
          peak = Math.max(peak, dist(r * 4));
        }
        if (peak > 85) sharp++;
      }
    }
    if (edges && sharp / edges >= 0.55) for (const p of comp) bg[p] = 1;
  }
  // Segunda regra: fundo preso costuma ser um branco chapado (quase todo puro, sem cor), mesmo quando a borda
  // é suave (fumaça, penas). Branco do corpo tem sombreado e um leve tom, então fica.
  const seen2 = new Uint8Array(W * H);
  for (let s = 0; s < W * H; s++) {
    if (bg[s] || seen2[s] || dist(s * 4) > HARD) continue;
    const comp = [s];
    seen2[s] = 1;
    for (let c = 0; c < comp.length; c++) {
      const p = comp[c];
      const x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= W * H || seen2[q] || bg[q] || dist(q * 4) > HARD) continue;
        seen2[q] = 1;
        comp.push(q);
      }
    }
    if (!flatHoles || comp.length < minHole) continue;
    let sum = 0;
    let flat = 0;
    let sat = 0;
    for (const p of comp) {
      const i = p * 4;
      const d = dist(i);
      sum += d;
      if (d <= 4) flat++;
      sat += Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]);
    }
    const n = comp.length;
    if (sum / n <= 6.5 && flat / n >= 0.3 && sat / n <= 4) for (const p of comp) bg[p] = 1;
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

// Divide um perfil (pixels ocupados por coluna ou por linha) em n faixas, usando os vãos vazios. Se houver
// mais faixas que o esperado (chamas, brilhos soltos), junta as separadas pelos menores vãos; se houver
// menos (criaturas encostadas), corta a maior faixa no ponto mais vazio do seu meio.
function bands(prof, n) {
  const max = Math.max(...prof);
  const minFill = Math.max(2, max * 0.01);
  let runs = [];
  let start = -1;
  for (let x = 0; x <= prof.length; x++) {
    const on = x < prof.length && prof[x] >= minFill;
    if (on && start < 0) start = x;
    if (!on && start >= 0) { runs.push([start, x - 1]); start = -1; }
  }
  const mass = r => prof.slice(r[0], r[1] + 1).reduce((a, b) => a + b, 0);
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
    for (let x = Math.round(a + (b - a) * 0.3); x <= Math.round(a + (b - a) * 0.7); x++) if (prof[x] < low) { low = prof[x]; cut = x; }
    runs.splice(k, 1, [a, cut], [cut + 1, b]);
  }
  return runs;
}

const solid = (px, W, x, y) => px[(y * W + x) * 4 + 3] > 60;
function rowProfile(px, W, H) {
  const p = new Array(H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(px, W, x, y)) p[y]++;
  return p;
}
function colProfile(px, W, y0, y1) {
  const p = new Array(W).fill(0);
  for (let x = 0; x < W; x++) for (let y = y0; y <= y1; y++) if (solid(px, W, x, y)) p[x]++;
  return p;
}

function cropTo512(cv, px, W, [x0, x1], [ry0, ry1]) {
  let y0 = ry1 + 1;
  let y1 = -1;
  for (let y = ry0; y <= ry1; y++) for (let x = x0; x <= x1; x++) if (solid(px, W, x, y)) { if (y < y0) y0 = y; if (y > y1) y1 = y; break; }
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
  return out.toBuffer('image/webp', 90);
}

// Recorta uma imagem com uma ou mais famílias (uma por linha). Devolve as famílias que não deram certo.
async function importImage(file, fams) {
  const img = await loadImage(fs.readFileSync(file));
  const { cv, px, W, H } = removeBackground(img);
  const keep = fams.some(f => f.some(id => KEEP_WHITE.has(id))) ? removeBackground(img, { flatHoles: false }) : null;
  const rows = fams.length === 1 ? [[0, H - 1]] : bands(rowProfile(px, W, H), fams.length);
  if (rows.length !== fams.length) return fams;
  const failed = [];
  fams.forEach((fam, r) => {
    const cols = bands(colProfile(px, W, rows[r][0], rows[r][1]), fam.length);
    if (cols.length !== fam.length) { failed.push(fam); return; }
    fam.forEach((id, j) => {
      const png = keep && KEEP_WHITE.has(id) ? cropTo512(keep.cv, keep.px, W, cols[j], rows[r]) : cropTo512(cv, px, W, cols[j], rows[r]);
      if (!png) return;
      fs.writeFileSync(path.join(OUT, `${id}.webp`), png);
      // uma arte .png antiga do mesmo primal teria prioridade sobre a nova
      const old = path.join(OUT, `${id}.png`);
      if (fs.existsSync(old)) fs.unlinkSync(old);
    });
  });
  return failed;
}

async function main() {
  const fams = families();
  const sheets = Math.ceil(fams.length / PER_SHEET);
  const pad = n => String(n).padStart(2, '0');
  const label = k => `#${pad(k + 1)} ${fams[k].map(id => SPECIES[id].name).join(', ')}`;
  const args = process.argv.slice(2);
  if (args[0] === 'lista') {
    fams.forEach((f, k) => {
      if (k % PER_SHEET === 0) console.log(`\nfolha${pad(k / PER_SHEET + 1)}.png`);
      console.log(`  ${pad(k + 1)}  ${f.map(id => `${SPECIES[id].name} (${id})`).join(' → ')}`);
    });
    return;
  }
  if (!fs.existsSync(IN)) fs.mkdirSync(IN, { recursive: true });
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  const only = new Set(args.map(Number).filter(Boolean));
  const want = k => !only.size || only.has(k + 1);
  const done = new Set();
  const report = (ks, failed) => ks.forEach(k => {
    if (failed.includes(fams[k])) console.log(`${label(k)}: não consegui separar os estágios (peça com mais espaço entre eles)`);
    else { done.add(k); console.log(label(k)); }
  });
  // avulsos têm prioridade: servem para refazer uma família que saiu errada na folha
  for (let k = 0; k < fams.length; k++) {
    if (!want(k)) continue;
    const file = findFile(k + 1);
    if (file) report([k], await importImage(file, [fams[k]]));
  }
  for (let sh = 0; sh < sheets; sh++) {
    const ks = [];
    for (let k = sh * PER_SHEET; k < Math.min(fams.length, (sh + 1) * PER_SHEET); k++) if (!done.has(k)) ks.push(k);
    if (!ks.some(want)) continue;
    const file = findFile(sh + 1, 'folha');
    if (!file) continue;
    const all = [];
    for (let k = sh * PER_SHEET; k < Math.min(fams.length, (sh + 1) * PER_SHEET); k++) all.push(k);
    const failed = await importImage(file, all.map(k => fams[k]));
    if (failed.length === all.length && all.length > 1) { console.log(`folha${pad(sh + 1)}: não encontrei ${all.length} linhas separadas`); continue; }
    report(ks.filter(want), failed);
  }
  const missing = fams.map((_, k) => k).filter(k => want(k) && !done.has(k));
  console.log(`\n${done.size} família(s) importada(s) para assets/primais.`);
  if (missing.length) console.log(`Sem arte ainda: ${missing.map(k => pad(k + 1)).join(', ')}`);
}

if (require.main === module) main().catch(err => { console.error(err); process.exit(1); });
module.exports = { removeBackground };
