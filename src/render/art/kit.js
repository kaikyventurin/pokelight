'use strict';
// Kit de desenho da arte vetorial dos primais: cores, formas com contorno e sombreamento em camadas
// (luz, sombra recortada e brilho), formas afuniladas ao longo de curvas e o rosto (olhos, boca, bochechas).

// ── Cores ──
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgbToHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  let h = 0; let s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}
function hslToRgb([h, s, l]) {
  h = (((h % 360) + 360) % 360) / 360;
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s; const p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
// desloca matiz (graus), saturação e luminosidade (−1..1)
function tone(hex, { h = 0, s = 0, l = 0 } = {}) {
  const [H, S, L] = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb([H + h, Math.max(0, Math.min(1, S + s)), Math.max(0, Math.min(1, L + l))]));
}
const mix = (a, b, t) => { const A = hexToRgb(a); const B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };

// ── Aleatório determinístico por espécie ──
function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let h = seed || 1; return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }

const TAU = Math.PI * 2;

// ── Pintura: preenchimento com gradiente, sombra recortada (cel shading), brilho e contorno ──
function paint(ctx, d, build, fill, box, { shade = 0.5, gloss = true, line, alpha = 1, glow } = {}) {
  const [x, y, w, h] = box;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 28; }
  ctx.beginPath(); build(ctx);
  const g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  g.addColorStop(0, tone(fill, { l: 0.09, s: 0.02 }));
  g.addColorStop(0.55, fill);
  g.addColorStop(1, tone(fill, { l: -0.07 }));
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  if (shade || gloss) {
    ctx.save(); ctx.clip();
    if (shade) {
      ctx.beginPath(); ctx.ellipse(x + w * 0.78, y + h * 1.02, w * 0.66, h * 0.52, -0.25, 0, TAU);
      ctx.fillStyle = rgba(tone(fill, { l: -0.2, s: 0.06, h: -8 }), shade); ctx.fill();
    }
    if (gloss) {
      ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + h * 0.22, w * 0.2, h * 0.1, -0.55, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fill();
    }
    ctx.restore();
  }
  const lw = line ?? d.lw;
  if (lw) {
    ctx.beginPath(); build(ctx);
    ctx.lineWidth = lw; ctx.strokeStyle = d.line; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
}

// formas prontas: [construtor do caminho, caixa]
const E = (cx, cy, rx, ry, rot = 0) => [c => c.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), rot, 0, TAU), [cx - rx, cy - ry, rx * 2, ry * 2]];
function poly(points, smooth = false) {
  const xs = points.map(p => p[0]); const ys = points.map(p => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const build = c => {
    if (!smooth) { c.moveTo(...points[0]); for (const p of points.slice(1)) c.lineTo(...p); c.closePath(); return; }
    // curva suave passando pelos pontos médios
    const n = points.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.moveTo(...mid(points[n - 1], points[0]));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(...points[i], ...mid(points[i], points[(i + 1) % n]));
    c.closePath();
  };
  return [build, box];
}
function oval(ctx, d, cx, cy, rx, ry, fill, opts = {}) { const [b, box] = E(cx, cy, rx, ry, opts.rot || 0); paint(ctx, d, b, fill, box, opts); }
function shape(ctx, d, points, fill, opts = {}) { const [b, box] = poly(points, opts.smooth); paint(ctx, d, b, fill, box, opts); }

// ── Formas afuniladas ao longo de uma curva (caudas, membros, chifres, tentáculos, corpos de serpente) ──
function bez(pts, t) {
  const u = 1 - t;
  if (pts.length === 2) return [pts[0][0] * u + pts[1][0] * t, pts[0][1] * u + pts[1][1] * t];
  if (pts.length === 3) { const [a, b, c] = pts; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }
  const [a, b, c, e] = pts;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1]];
}
function dir(pts, t) {
  const a = bez(pts, Math.max(0, t - 0.01)); const b = bez(pts, Math.min(1, t + 0.01));
  const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}
// largura vai de w0 a w1 (ease opcional); pontas arredondadas (round) ou agudas
function taper(pts, w0, w1, { n = 24, ease = t => t, capStart = true, capEnd = true, shift = 0 } = {}) {
  const L = []; const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const p = bez(pts, t); const [dx, dy] = dir(pts, t);
    const w = Math.max(0.5, (w0 + (w1 - w0) * ease(t)) / 2);
    const px = p[0] - dy * shift * w; const py = p[1] + dx * shift * w;
    L.push([px - dy * w, py + dx * w]); R.push([px + dy * w, py - dx * w]);
  }
  const all = L.concat(R);
  const xs = all.map(p => p[0]); const ys = all.map(p => p[1]);
  const box = [Math.min(...xs) - w0 / 2, Math.min(...ys) - w0 / 2, Math.max(...xs) - Math.min(...xs) + w0, Math.max(...ys) - Math.min(...ys) + w0];
  const p0 = bez(pts, 0); const pn = bez(pts, 1); const d0 = dir(pts, 0); const dn = dir(pts, 1);
  const f0 = Math.atan2(d0[1], d0[0]); const fn = Math.atan2(dn[1], dn[0]);
  const build = c => {
    c.moveTo(...L[0]);
    for (const p of L.slice(1)) c.lineTo(...p);
    if (capEnd && w1 > 2) c.arc(pn[0], pn[1], w1 / 2, fn + Math.PI / 2, fn - Math.PI / 2, true);
    for (const p of R.slice().reverse()) c.lineTo(...p);
    if (capStart && w0 > 2) c.arc(p0[0], p0[1], w0 / 2, f0 - Math.PI / 2, f0 + Math.PI / 2, true);
    c.closePath();
  };
  return [build, box];
}
function limb(ctx, d, pts, w0, w1, fill, opts = {}) { const [b, box] = taper(pts, w0, w1, opts); paint(ctx, d, b, fill, box, opts); }

// linha de detalhe (dobras, garras, contornos internos)
function stroke(ctx, d, pts, { w, color, alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.beginPath(); ctx.moveTo(...pts[0]);
  if (pts.length === 2) ctx.lineTo(...pts[1]);
  else if (pts.length === 3) ctx.quadraticCurveTo(...pts[1], ...pts[2]);
  else ctx.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
  ctx.lineWidth = w ?? d.lw * 0.6; ctx.strokeStyle = color || d.line; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

// recorta pelo caminho de uma forma para desenhar padrões (manchas, listras, barriga)
function clipTo(ctx, build, fn) { ctx.save(); ctx.beginPath(); build(ctx); ctx.clip(); fn(); ctx.restore(); }

// estrela/brilho de 4 pontas
function sparkle(ctx, x, y, r, color = '#ffffff', alpha = 0.9) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill(); ctx.restore();
}

// ── Rosto ──
// olho grande estilo anime: esclera, íris com gradiente, pupila, dois brilhos; "fierce" desenha pálpebra inclinada
function eye(ctx, d, x, y, r, { fierce = 0, inner = 1, look = [-0.22, 0.05], squash = 1, closed = false } = {}) {
  if (closed) { stroke(ctx, d, [[x - r * 0.8, y], [x, y + r * 0.55], [x + r * 0.8, y]], { w: d.lw * 0.8 }); return; }
  const rx = r * 0.78; const ry = r * squash;
  // esclera
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.clip();
  // íris
  const ix = x + look[0] * rx; const iy = y + look[1] * ry;
  const ir = rx * (d.st === 0 ? 0.82 : 0.72);
  const g = ctx.createLinearGradient(ix, iy - ir, ix, iy + ir);
  g.addColorStop(0, tone(d.iris, { l: -0.18 })); g.addColorStop(0.6, d.iris); g.addColorStop(1, tone(d.iris, { l: 0.2 }));
  ctx.beginPath(); ctx.ellipse(ix, iy, ir, ir * 1.12, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
  // pupila (fenda em espécies ferozes/répteis)
  ctx.beginPath();
  if (d.f.slit) ctx.ellipse(ix, iy, ir * 0.22, ir * 0.85, 0, 0, TAU);
  else ctx.ellipse(ix, iy, ir * 0.5, ir * 0.58, 0, 0, TAU);
  ctx.fillStyle = '#16121f'; ctx.fill();
  // sombra da pálpebra superior
  ctx.beginPath(); ctx.ellipse(x, y - ry * 0.9, rx * 1.2, ry * 0.45, 0, 0, TAU); ctx.fillStyle = 'rgba(40,20,70,0.18)'; ctx.fill();
  // brilhos
  ctx.beginPath(); ctx.ellipse(ix - ir * 0.32, iy - ir * 0.42, ir * 0.3, ir * 0.36, 0, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath(); ctx.arc(ix + ir * 0.35, iy + ir * 0.4, ir * 0.14, 0, TAU); ctx.fill();
  ctx.restore();
  // contorno (mais grosso em cima, como em ilustração)
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.lineWidth = d.lw * 0.55; ctx.strokeStyle = d.line; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = d.lw * 1.05; ctx.stroke();
  ctx.restore();
  // pálpebra feroz: cobre o topo inclinando para o centro do rosto
  if (fierce) {
    const a = y - ry * (1.15 - fierce * 0.55); const b = y - ry * (1.15 - fierce * 0.95);
    const left = inner > 0 ? a : b; const right = inner > 0 ? b : a;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x - rx * 1.3, y - ry * 1.6); ctx.lineTo(x + rx * 1.3, y - ry * 1.6);
    ctx.lineTo(x + rx * 1.3, right); ctx.lineTo(x - rx * 1.3, left); ctx.closePath();
    ctx.fillStyle = d.skin; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - rx * 1.15, left + (right - left) * 0.07); ctx.lineTo(x + rx * 1.15, right - (right - left) * 0.07);
    ctx.lineWidth = d.lw * 1.1; ctx.strokeStyle = d.line; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }
}

// par de olhos em vista 3/4 (o olho distante fica menor)
function eyes(ctx, d, x, y, size, { gap = 1, fierce, sideways = true } = {}) {
  const f = fierce ?? (d.st === 2 ? 0.75 : d.st === 1 ? 0.35 : 0);
  if (sideways) {
    eye(ctx, d, x - size * 1.05 * gap, y + size * 0.05, size * 0.86, { fierce: f, inner: 1, squash: 1.05 });
    eye(ctx, d, x + size * 0.75 * gap, y, size, { fierce: f, inner: -1, squash: 1.05 });
  } else {
    eye(ctx, d, x - size * 0.95 * gap, y, size, { fierce: f, inner: 1, look: [0, 0.05] });
    eye(ctx, d, x + size * 0.95 * gap, y, size, { fierce: f, inner: -1, look: [0, 0.05] });
  }
}

function mouth(ctx, d, x, y, w, { open = false, fang = false, frown = false } = {}) {
  ctx.save();
  if (open) {
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + w * 1.6, x + w, y); ctx.quadraticCurveTo(x, y + w * 0.3, x - w, y); ctx.closePath();
    ctx.fillStyle = '#5b1f3a'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(x + w * 0.1, y + w * 1.1, w * 0.6, w * 0.45, 0, 0, TAU); ctx.fillStyle = '#ff7f9e'; ctx.fill(); ctx.restore();
    ctx.lineWidth = d.lw * 0.6; ctx.strokeStyle = d.line; ctx.lineJoin = 'round'; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x, y + (frown ? -w * 0.5 : w * 0.7), x + w, y);
    ctx.lineWidth = d.lw * 0.6; ctx.strokeStyle = d.line; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (fang) {
    ctx.beginPath(); ctx.moveTo(x - w * 0.55, y + w * 0.12); ctx.lineTo(x - w * 0.35, y + w * 0.75); ctx.lineTo(x - w * 0.15, y + w * 0.22); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = d.lw * 0.4; ctx.strokeStyle = d.line; ctx.stroke();
  }
  ctx.restore();
}

function blush(ctx, x, y, r) {
  ctx.save(); ctx.fillStyle = 'rgba(255,120,150,0.38)';
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, TAU); ctx.fill(); ctx.restore();
}

// rosto completo sobre uma cabeça (hx, hy, raio hr); facing: 'left' (3/4) ou 'front'
function face(ctx, d, hx, hy, hr, { facing = 'left', mouthY = 0.42, eyeY = -0.02, eyeSize, open, fang, noBlush, gap } = {}) {
  const es = eyeSize ?? hr * [0.3, 0.27, 0.245][d.st];
  const side = facing === 'left';
  const ex = side ? hx - hr * 0.18 : hx;
  eyes(ctx, d, ex, hy + hr * eyeY, es, { sideways: side, gap });
  const mx = side ? hx - hr * 0.3 : hx;
  mouth(ctx, d, mx, hy + hr * mouthY, hr * 0.13, { open: open ?? (d.st === 0 && d.r() < 0.6), fang: fang ?? (d.st === 2 || d.f.fang) });
  if (!noBlush && d.st === 0) { blush(ctx, ex - es * 1.6, hy + hr * 0.28, es * 0.55); blush(ctx, ex + es * 1.5, hy + hr * 0.26, es * 0.6); }
}

module.exports = { tone, mix, rgba, hash, rng, TAU, paint, E, poly, oval, shape, bez, dir, taper, limb, stroke, clipTo, sparkle, eye, eyes, mouth, blush, face };
