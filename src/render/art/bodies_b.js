'use strict';
// Corpos dos primais não-mamíferos: insetos, crustáceos, moluscos, espíritos flutuantes, plantas e golens.
const K = require('./kit');
const A = require('./bodies_a');
const { oval, shape, limb, stroke, paint, E, clipTo, face, tone, mix, TAU, sparkle } = K;
const GROUND = A.GROUND;

// ── Inseto ──
function insect(ctx, d, H) {
  const f = d.f; const v = f.variant || 'bug';
  const spider = v === 'spider';
  const hx = 175; const hy = 345; const hr = spider ? 58 : 54;
  const tx = 245; const ty = 362;
  const ax = spider ? 330 : 335; const ay = spider ? 345 : 366; const arx = spider ? 92 : v === 'ant' ? 62 : 82; const ary = spider ? 82 : v === 'ant' ? 50 : 60;
  const a = { head: [hx, hy, hr], top: [hx, hy - hr], back: [ax, ay - ary], tail: [ax + arx, ay], forehead: [hx - 5, hy - hr * 0.55], side: [tx + 10, ty - 30], ground: GROUND, w: 330 };
  H.back(a);
  const wc = 'rgba(220,240,255,0.55)';
  if (v === 'butterfly' || v === 'moth') {
    // duas asas superiores grandes e duas inferiores com cauda, abertas em leque atrás do corpo
    const c1 = f.wingColor || tone(mix(d.skin, d.accent, 0.35), { s: 0.15 }); const c2 = f.wingColor2 || tone(d.second, { s: 0.2, l: -0.05 });
    const big = 1 + d.st * 0.12; const moth = v === 'moth';
    for (const side of [1, 0]) {
      const ox = side ? 46 : 0; const oy = side ? -14 : 0; const k = side ? -0.1 : 0;
      const rx = tx + 8 + ox; const ry = ty - 22 + oy;
      // superior
      const up = c => { c.moveTo(rx, ry); c.bezierCurveTo(rx - 95 * big, ry - 60 * big, rx - 80 * big, ry - 215 * big, rx + 10 * big, ry - 205 * big); c.bezierCurveTo(rx + 90 * big, ry - 200 * big, rx + 120 * big, ry - 120 * big, rx + 70 * big, ry - 45 * big); c.quadraticCurveTo(rx + 40, ry - 10, rx, ry); c.closePath(); };
      const ubox = [rx - 90 * big, ry - 215 * big, 210 * big, 215 * big];
      K.paint(ctx, d, up, tone(c1, { l: k }), ubox, { shade: 0.3 });
      clipTo(ctx, up, () => {
        ctx.fillStyle = tone(c1, { l: -0.25 + k, s: 0.1 }); ctx.beginPath(); ctx.ellipse(rx + 5 * big, ry - 175 * big, 95 * big, 40 * big, -0.2, 0, TAU); ctx.fill();
        if (!side) { ctx.fillStyle = d.belly; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(rx - 45 * big + j * 30 * big, ry - 180 * big + Math.abs(j - 1.5) * 10, 7, 0, TAU); ctx.fill(); } }
      });
      ctx.beginPath(); up(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      // inferior
      const lo = c => { c.moveTo(rx + 4, ry + 14); c.bezierCurveTo(rx + 90 * big, ry - 40 * big, rx + 150 * big, ry + 10 * big, rx + 120 * big, ry + 60 * big); if (!moth) c.quadraticCurveTo(rx + 125 * big, ry + 110 * big, rx + 105 * big, ry + 125 * big); c.quadraticCurveTo(rx + 70 * big, ry + 80 * big, rx + 30, ry + 50); c.quadraticCurveTo(rx + 5, ry + 40, rx + 4, ry + 14); c.closePath(); };
      K.paint(ctx, d, lo, tone(c2, { l: k }), [rx, ry - 40 * big, 150 * big, 170 * big], { shade: 0.3 });
      if (!side) {
        oval(ctx, d, rx - 5 * big, ry - 120 * big, 24 * big, 24 * big, d.belly, { line: d.lw * 0.5, gloss: false });
        oval(ctx, d, rx - 5 * big, ry - 120 * big, 12 * big, 12 * big, moth ? '#2d2438' : d.accent, { line: 0 });
        oval(ctx, d, rx + 85 * big, ry + 35 * big, 13 * big, 13 * big, d.belly, { line: d.lw * 0.5, gloss: false });
        for (const q of [[rx + 20, ry - 30], [rx - 30, ry - 90]]) stroke(ctx, d, [[rx, ry], q], { w: d.lw * 0.35, alpha: 0.5 });
      }
    }
    if (moth) for (let j = 0; j < 5; j++) sparkle(ctx, tx - 60 + d.r() * 220, ty - 230 + d.r() * 200, 5 + d.r() * 5, '#fff3c0', 0.8);
  } else if (v === 'bee' || v === 'fly' || v === 'mosquito' || v === 'firefly') {
    for (const side of [1, 0]) oval(ctx, d, tx + 40 + side * 30, ty - 95 - side * 10, 40, 72, wc, { rot: 0.5 + side * 0.3, line: d.lw * 0.5, alpha: 0.9, gloss: true, shade: 0 });
  }
  // pernas
  const legs = spider ? 4 : 3;
  for (let side = 0; side < 2; side++) for (let k = 0; k < legs; k++) {
    const bx = (spider ? 270 : tx) + (k - 1) * 26 + side * 12; const by = ty + 10;
    const kneeX = bx + (k - (legs - 1) / 2) * 38 + (side ? 14 : 0); const kneeY = by - (spider ? 70 : v === 'mosquito' ? 80 : 30);
    const footX = kneeX + (k - (legs - 1) / 2) * 24 - 6; const footY = GROUND - 4;
    const c = side ? d.skin : tone(d.skin, { l: -0.12 });
    limb(ctx, d, [[bx, by], [kneeX, kneeY]], spider ? 14 : 11, spider ? 12 : 9, c, { gloss: false });
    limb(ctx, d, [[kneeX, kneeY], [footX, footY]], spider ? 12 : 9, 5, c, { gloss: false });
  }
  // abdômen
  const [ab, abox] = v === 'ant' ? E(ax, ay, arx, ary, 0.1) : E(ax, ay, arx, ary, spider ? -0.1 : 0.15);
  paint(ctx, d, ab, f.abdomen || d.skin, abox);
  clipTo(ctx, ab, () => {
    if (v === 'bee') { ctx.fillStyle = '#2d2438'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(ax - 30 + k * 38, ay, 12, ary * 1.2, 0.15, 0, TAU); ctx.fill(); } }
    if (v === 'firefly') { const g = ctx.createRadialGradient(ax + 30, ay, 5, ax + 30, ay, 70); g.addColorStop(0, '#fffbd0'); g.addColorStop(1, 'rgba(255,240,120,0.2)'); ctx.fillStyle = g; ctx.fillRect(ax - 60, ay - 80, 200, 160); }
    if (spider) { ctx.fillStyle = d.accent; ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.lineTo(ax + 20, ay); ctx.lineTo(ax, ay + 40); ctx.lineTo(ax - 20, ay); ctx.closePath(); ctx.fill(); }
  });
  ctx.beginPath(); ab(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  if (v === 'beetle' || v === 'ladybug') {
    const sc = f.shellColor || d.second;
    shape(ctx, d, [[tx + 5, ty - 45], [ax + arx * 0.6, ay - ary * 1.15], [ax + arx * 1.05, ay + 5], [ax + arx * 0.5, ay + ary * 0.85], [tx + 10, ty + 30]], sc, { smooth: true });
    stroke(ctx, d, [[tx + 10, ty - 35], [ax + 10, ay - 20], [ax + arx * 0.95, ay + 5]], { w: d.lw * 0.6 });
    if (v === 'ladybug') for (const [px, py, r] of [[290, 280, 13], [350, 300, 15], [320, 345, 12], [385, 330, 10]]) oval(ctx, d, px, py, r, r, '#2d2438', { line: 0, gloss: false, shade: 0 });
  }
  // tórax
  oval(ctx, d, tx, ty, 44, 40, tone(d.skin, { l: -0.03 }));
  if (v === 'bee') oval(ctx, d, tx - 2, ty - 20, 34, 18, '#ffe9a8', { line: 0, gloss: false, shade: 0 });
  // cabeça
  H.head(a);
  if (!spider) for (const s of [0, 1]) { limb(ctx, d, [[hx - 10 + s * 25, hy - hr * 0.8], [hx - 30 + s * 30, hy - hr * 1.7], [hx - 60 + s * 35, hy - hr * 2.05]], 5, 4, d.line, { line: 0 }); oval(ctx, d, hx - 60 + s * 35, hy - hr * 2.05, 9, 9, f.antennaTip || d.accent, { line: d.lw * 0.5 }); }
  oval(ctx, d, hx, hy, hr, hr * 0.92, d.skin);
  if (f.horn) limb(ctx, d, [[hx - 10, hy - hr * 0.5], [hx - 50, hy - hr * 1.3], [hx - 20, hy - hr * (1.8 + d.st * 0.2)]], 30, 4, f.hornColor || tone(d.second, { l: -0.1 }), { capEnd: false });
  if (spider) { for (const [px, py] of [[hx - 30, hy - 30], [hx + 15, hy - 34]]) oval(ctx, d, px, py, 6, 6, '#2d2438', { line: 0, shade: 0 }); }
  if (v === 'mosquito') limb(ctx, d, [[hx - hr * 0.8, hy + 10], [hx - hr * 1.9, hy + 30]], 6, 2, d.line, { line: 0 });
  if (f.mandibles) for (const s of [-1, 1]) limb(ctx, d, [[hx - hr * 0.7, hy + 18 + s * 10], [hx - hr * 1.25, hy + 22 + s * 22], [hx - hr * 1.1, hy + 26]], 12, 3, tone(d.skin, { l: -0.15 }), { capEnd: false });
  face(ctx, d, hx, hy, hr, { eyeY: -0.08, mouthY: 0.45 });
  H.front(a);
  return a;
}

// ── Crustáceos e escorpião ──
function crab(ctx, d, H) {
  const f = d.f; const v = f.variant || 'crab';
  const bx = v === 'shrimp' ? 270 : 256; const by = v === 'crab' ? 350 : 340;
  const a = { head: [v === 'crab' ? 230 : 190, v === 'crab' ? 300 : 290, 60], top: [230, 230], back: [280, 290], tail: [380, 330], forehead: [220, 280], side: [300, 320], ground: GROUND, w: 340 };
  H.back(a);
  const shellC = d.skin;
  if (v === 'scorpion') {
    const pts = [[320, 350], [430, 360], [450, 210], [330, 170]];
    limb(ctx, d, pts, 40, 20, tone(shellC, { l: -0.05 }));
    for (let k = 1; k < 7; k++) { const p = K.bez(pts, k / 7); const [dx, dy] = K.dir(pts, k / 7); stroke(ctx, d, [[p[0] - dy * 20, p[1] + dx * 20], [p[0] + dy * 20, p[1] - dx * 20]], { w: d.lw * 0.5 }); }
    shape(ctx, d, [[335, 165], [285, 185], [300, 150], [330, 140]], d.accent, { smooth: true });
  }
  if (v === 'lobster' || v === 'shrimp') {
    const pts = v === 'shrimp' ? [[250, 340], [380, 360], [430, 290], [400, 230]] : [[280, 350], [380, 360], [440, 330]];
    limb(ctx, d, pts, 70, 34, shellC);
    for (let k = 1; k < 6; k++) { const p = K.bez(pts, k / 6); const [dx, dy] = K.dir(pts, k / 6); stroke(ctx, d, [[p[0] - dy * 30, p[1] + dx * 30], [p[0] + dy * 30, p[1] - dx * 30]], { w: d.lw * 0.5 }); }
    const end = K.bez(pts, 1);
    shape(ctx, d, [[end[0], end[1]], [end[0] + 50, end[1] - 40], [end[0] + 60, end[1] + 5], [end[0] + 45, end[1] + 45]], tone(shellC, { l: 0.05 }), { smooth: true });
  }
  // pernas
  for (let side = 0; side < 2; side++) for (let k = 0; k < 3; k++) {
    const lx = bx - 40 + k * 38 + side * 18; const c = side ? shellC : tone(shellC, { l: -0.12 });
    limb(ctx, d, [[lx, by + 10], [lx + 30 + k * 6, by + 30], [lx + 22 + k * 10, GROUND - 4]], 12, 5, c, { gloss: false });
  }
  // garras
  const clawC = tone(shellC, { l: 0.03 });
  const clawBig = v === 'shrimp' ? 0.9 : 1 + d.st * 0.15;
  for (const side of [1, 0]) {
    const sx = side ? bx + 60 : bx - 70; const c = side ? tone(clawC, { l: -0.1 }) : clawC;
    const cx = side ? sx + 10 : sx - 75; const cy = by - 110 - side * 10;
    limb(ctx, d, [[sx, by - 10], [sx - (side ? -20 : 40), by - 60], [cx + 10, cy + 40]], 18, 16, c, { gloss: false });
    shape(ctx, d, [[cx - 40 * clawBig, cy], [cx - 10, cy - 45 * clawBig], [cx + 40 * clawBig, cy - 20], [cx + 30 * clawBig, cy + 35 * clawBig], [cx - 10, cy + 40 * clawBig]], c, { smooth: true });
    shape(ctx, d, [[cx - 40 * clawBig, cy - 2], [cx - 60 * clawBig, cy - 30 * clawBig], [cx - 25 * clawBig, cy - 25 * clawBig]], c, { smooth: true });
  }
  // carapaça
  let bb; let bbox;
  if (v === 'crab') [bb, bbox] = K.poly([[bx - 130, by + 5], [bx - 100, by - 70], [bx, by - 90], [bx + 100, by - 70], [bx + 130, by + 5], [bx + 60, by + 45], [bx - 60, by + 45]], true);
  else [bb, bbox] = E(bx - 20, by - 10, 90, 62);
  paint(ctx, d, bb, shellC, bbox);
  A.pattern(ctx, d, bb, bbox);
  clipTo(ctx, bb, () => { ctx.beginPath(); ctx.ellipse(bx - 10, by + 45, 120, 35, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill(); });
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  H.head(a);
  // olhos em pedúnculos (caranguejo) ou rosto na carapaça
  if (v === 'crab') {
    for (const [ex, s] of [[bx - 45, 1], [bx + 25, -1]]) { limb(ctx, d, [[ex, by - 70], [ex - 4, by - 115]], 12, 10, shellC, { gloss: false }); K.eye(ctx, d, ex - 4, by - 128, 22, { fierce: d.st === 2 ? 0.7 : 0, inner: s, look: [0, 0.05] }); }
    K.mouth(ctx, d, bx - 10, by - 15, 16, { open: d.st === 0 });
    if (d.st === 0) { K.blush(ctx, bx - 70, by - 25, 13); K.blush(ctx, bx + 50, by - 25, 13); }
    a.head = [bx - 10, by - 60, 70]; a.top = [bx - 10, by - 150];
  } else {
    if (v !== 'scorpion') for (const s of [0, 1]) limb(ctx, d, [[bx - 90, by - 40 + s * 8], [bx - 170, by - 150 + s * 20], [bx - 120, by - 230 + s * 30]], 6, 2, d.accent, { gloss: false, capEnd: false });
    face(ctx, d, bx - 55, by - 20, 58, { eyeY: -0.25, mouthY: 0.35 });
  }
  H.front(a);
  return a;
}

// ── Moluscos: caracol, eremita e cefalópodes ──
function mollusk(ctx, d, H) {
  const f = d.f; const v = f.variant || 'snail';
  const a = { head: [170, 300, 58], top: [170, 230], back: [300, 230], tail: [380, 420], forehead: [165, 270], side: [300, 300], ground: GROUND, w: 330 };
  H.back(a);
  if (v === 'octopus' || v === 'squid') {
    const cx = 256; const cy = v === 'squid' ? 230 : 250;
    const tc = tone(d.skin, { l: -0.06 });
    for (let k = 0; k < 6; k++) {
      const x0 = cx - 70 + k * 28; const dirx = (k - 2.5) * 32;
      const pts = [[x0, cy + 60], [x0 + dirx * 0.4, cy + 150], [x0 + dirx, cy + 160], [x0 + dirx * 1.3, cy + 110 + (k % 2) * 30]];
      limb(ctx, d, pts, 30, 8, k % 2 ? d.skin : tc, { gloss: false });
      for (let j = 1; j < 4; j++) { const p = K.bez(pts, j / 4); oval(ctx, d, p[0], p[1] + 6, 4, 4, d.belly, { line: 0, gloss: false, shade: 0 }); }
    }
    let bb; let bbox;
    if (v === 'squid') [bb, bbox] = K.poly([[cx - 75, cy + 70], [cx - 70, cy - 40], [cx, cy - 175], [cx + 70, cy - 40], [cx + 75, cy + 70]], true);
    else [bb, bbox] = E(cx, cy, 105, 100);
    if (v === 'squid') for (const s of [-1, 1]) shape(ctx, d, [[cx + s * 30, cy - 120], [cx + s * 100, cy - 140], [cx + s * 55, cy - 70]], d.second, { smooth: true });
    paint(ctx, d, bb, d.skin, bbox);
    A.pattern(ctx, d, bb, bbox);
    ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
    H.head(a);
    face(ctx, d, cx, cy + 25, 80, { facing: 'front', eyeY: -0.05, mouthY: 0.45 });
    Object.assign(a, { head: [cx, cy, 100], top: [cx, cy - (v === 'squid' ? 175 : 100)], back: [cx, cy - 90] });
    H.front(a);
    return a;
  }
  // concha em espiral
  const shellX = v === 'hermit' ? 280 : 300; const shellY = v === 'hermit' ? 300 : 300; const sr = v === 'hermit' ? 115 : 92 + d.st * 6;
  if (v === 'snail') {
    const pts = [[120, 420], [250, 450], [400, 440]];
    limb(ctx, d, pts, 70, 40, d.skin, { gloss: false });
    limb(ctx, d, [[150, 410], [140, 330], [150, 270]], 64, 56, d.skin);
    for (const s of [0, 1]) { limb(ctx, d, [[140 + s * 30, 260], [120 + s * 45, 185]], 9, 7, d.skin, { gloss: false }); }
  }
  if (v === 'hermit') for (let k = 0; k < 3; k++) A.leg(ctx, d, 190 + k * 50, 360, 22, tone(d.skin, { l: -0.08 }), { lean: -10 + k * 4 });
  const shellC = f.shellColor || d.second;
  const [sb, sbox] = E(shellX, shellY, sr, sr * 0.95);
  paint(ctx, d, sb, shellC, sbox);
  clipTo(ctx, sb, () => {
    ctx.strokeStyle = d.line; ctx.lineWidth = d.lw * 0.7; ctx.beginPath();
    for (let t = 0; t < 4.2 * Math.PI; t += 0.1) { const r = sr * (1 - t / (4.6 * Math.PI)); const x = shellX + Math.cos(t) * r * 0.85 + 10; const y = shellY + Math.sin(t) * r * 0.8; if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    if (v === 'hermit' || f.metal) for (let k = 0; k < 6; k++) { const ang = k * 1.05; oval(ctx, d, shellX + Math.cos(ang) * sr * 0.7, shellY + Math.sin(ang) * sr * 0.7, 9, 9, d.accent, { line: d.lw * 0.4 }); }
  });
  ctx.beginPath(); sb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  H.head(a);
  if (v === 'snail') {
    for (const s of [0, 1]) K.eye(ctx, d, 120 + s * 45, 180, 20, { inner: s ? -1 : 1, fierce: d.st === 2 ? 0.6 : 0, look: [0, 0.1] });
    K.mouth(ctx, d, 132, 305, 12, { open: d.st === 0 });
    if (d.st === 0) K.blush(ctx, 112, 290, 12);
    Object.assign(a, { head: [150, 290, 50], top: [shellX, shellY - sr], back: [shellX, shellY - sr] });
  } else {
    // eremita: rosto espiando da abertura da concha
    oval(ctx, d, shellX - sr * 0.6, shellY + 20, 62, 58, '#2d2438', { line: d.lw, gloss: false });
    oval(ctx, d, shellX - sr * 0.6 - 8, shellY + 30, 50, 44, d.skin);
    face(ctx, d, shellX - sr * 0.6 - 8, shellY + 25, 48, { facing: 'front', eyeY: -0.1, mouthY: 0.5 });
    for (const side of [0, 1]) { const cx = shellX - sr * 0.6 - 70 + side * 30; oval(ctx, d, cx, shellY + 85, 28, 22, side ? tone(d.skin, { l: -0.08 }) : d.skin); }
    Object.assign(a, { head: [shellX - sr * 0.6, shellY + 20, 60], top: [shellX, shellY - sr], back: [shellX + 20, shellY - sr] });
  }
  H.front(a);
  return a;
}

// ── Espíritos e seres elementais flutuantes ──
function spirit(ctx, d, H) {
  const f = d.f; const v = f.variant || 'ghost';
  const cx = 256; const cy = 250; const R = 105 + d.st * 8;
  const a = { head: [cx, cy, R], top: [cx, cy - R], back: [cx + R * 0.6, cy - R * 0.6], tail: [cx + R, cy + R * 0.5], forehead: [cx, cy - R * 0.45], side: [cx + R * 0.7, cy], ground: GROUND, w: R * 2.4, float: true };
  H.back(a);
  const glow = f.glow || null;
  const col = d.skin;
  let faceY = cy; let faceR = R; let faceOpts = { facing: 'front', eyeY: -0.05, mouthY: 0.42 };
  switch (v) {
    case 'ghost': case 'mist': {
      const pts = [[cx - R * 0.95, cy + R * 0.2], [cx - R * 0.85, cy - R * 0.7], [cx, cy - R * 1.08], [cx + R * 0.85, cy - R * 0.7], [cx + R * 0.95, cy + R * 0.25], [cx + R * 1.35, cy + R * 0.95], [cx + R * 0.7, cy + R * 0.75], [cx + R * 0.3, cy + R * 1.0], [cx - R * 0.15, cy + R * 0.72], [cx - R * 0.6, cy + R * 0.95]];
      const [b, box] = K.poly(pts, true);
      paint(ctx, d, b, col, box, { alpha: v === 'mist' ? 0.82 : 0.95, glow });
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * R * 0.75, cy + R * 0.05], [cx + s * R * 1.2, cy - R * 0.1]], 34, 22, col, { alpha: 0.95 });
      break;
    }
    case 'skull': {
      const [b, box] = K.poly([[cx - R, cy - R * 0.05], [cx - R * 0.8, cy - R * 0.8], [cx, cy - R * 1.05], [cx + R * 0.8, cy - R * 0.8], [cx + R, cy - R * 0.05], [cx + R * 0.6, cy + R * 0.45], [cx + R * 0.55, cy + R * 0.8], [cx - R * 0.55, cy + R * 0.8], [cx - R * 0.6, cy + R * 0.45]], true);
      paint(ctx, d, b, f.boneColor || '#f2ead8', box, { glow });
      for (let k = -2; k <= 2; k++) stroke(ctx, d, [[cx + k * R * 0.2, cy + R * 0.5], [cx + k * R * 0.2, cy + R * 0.78]], { w: d.lw * 0.5 });
      for (const s of [-1, 1]) {
        oval(ctx, d, cx + s * R * 0.4, cy - R * 0.1, R * 0.27, R * 0.3, '#251a33', { gloss: false, shade: 0 });
        oval(ctx, d, cx + s * R * 0.4, cy - R * 0.08, R * 0.1, R * 0.12, d.iris, { line: 0, glow: d.iris, shade: 0 });
      }
      shape(ctx, d, [[cx - 12, cy + R * 0.2], [cx, cy + R * 0.05], [cx + 12, cy + R * 0.2]], '#251a33', { line: 0, gloss: false, shade: 0 });
      if (f.bones) for (const s of [-1, 1]) limb(ctx, d, [[cx + s * R * 0.7, cy + R * 0.7], [cx + s * R * 1.25, cy + R * 0.2]], 22, 22, '#f2ead8');
      H.front(a); return a;
    }
    case 'flame': {
      const pts = [[cx - R * 0.85, cy + R * 0.3], [cx - R * 0.9, cy - R * 0.25], [cx - R * 0.55, cy - R * 0.55], [cx - R * 0.6, cy - R * 1.05], [cx - R * 0.15, cy - R * 0.75], [cx, cy - R * 1.45], [cx + R * 0.3, cy - R * 0.8], [cx + R * 0.7, cy - R * 1.1], [cx + R * 0.7, cy - R * 0.45], [cx + R * 0.95, cy - R * 0.1], [cx + R * 0.85, cy + R * 0.45], [cx, cy + R * 0.95]];
      const [b, box] = K.poly(pts, true);
      paint(ctx, d, b, col, box, { glow: glow || '#ffb347' });
      clipTo(ctx, b, () => { ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.4, R * 0.65, R * 0.6, 0, 0, TAU); ctx.fillStyle = '#ffe9a0'; ctx.fill(); });
      ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      faceY = cy + R * 0.15; faceR = R * 0.8;
      break;
    }
    case 'candle': {
      shape(ctx, d, [[cx - R * 0.55, cy - R * 0.2], [cx + R * 0.55, cy - R * 0.25], [cx + R * 0.6, cy + R * 1.4], [cx - R * 0.6, cy + R * 1.4]], col, { smooth: false });
      for (const [x, l] of [[cx - R * 0.3, 0.5], [cx + R * 0.25, 0.35]]) limb(ctx, d, [[x, cy - R * 0.2], [x, cy + R * l]], 22, 18, col, { gloss: false });
      flameAt(ctx, d, cx, cy - R * 0.3, R * 0.6);
      faceY = cy + R * 0.45; faceR = R * 0.55;
      break;
    }
    case 'lantern': {
      const [b, box] = E(cx, cy + 10, R * 0.9, R * 1.05);
      paint(ctx, d, b, col, box, { glow: '#ffcf6a' });
      clipTo(ctx, b, () => { const g = ctx.createRadialGradient(cx, cy + 20, 10, cx, cy + 20, R); g.addColorStop(0, 'rgba(255,240,180,0.85)'); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2.2); ctx.strokeStyle = d.line; ctx.lineWidth = 3; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(cx, cy + 10, Math.abs(k) * R * 0.28, R * 1.05, 0, 0, TAU); ctx.stroke(); } });
      ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      for (const y of [cy - R * 1.02, cy + R * 1.08]) shape(ctx, d, [[cx - R * 0.45, y - 14], [cx + R * 0.45, y - 14], [cx + R * 0.4, y + 14], [cx - R * 0.4, y + 14]], d.f.capColor || '#3b2d4f', { smooth: false });
      limb(ctx, d, [[cx, cy + R * 1.2], [cx + 8, cy + R * 1.6]], 10, 16, '#e14b4b', { gloss: false });
      break;
    }
    case 'cloud': {
      for (const [ox, oy, r] of [[-0.6, 0.15, 0.55], [0.6, 0.15, 0.55], [-0.25, -0.3, 0.62], [0.3, -0.25, 0.58], [0, 0.25, 0.65]]) oval(ctx, d, cx + ox * R, cy + oy * R, r * R, r * R * 0.9, col, { line: d.lw, gloss: false, shade: 0.25 });
      clipTo(ctx, c => { c.rect(0, 0, 512, 512); }, () => {});
      // reaplica o miolo sem contorno para unir as bolhas
      for (const [ox, oy, r] of [[-0.6, 0.15, 0.5], [0.6, 0.15, 0.5], [-0.25, -0.3, 0.57], [0.3, -0.25, 0.53], [0, 0.25, 0.6]]) oval(ctx, d, cx + ox * R, cy + oy * R, r * R, r * R * 0.88, col, { line: 0, gloss: false, shade: 0.2 });
      if (f.storm) { shape(ctx, d, [[cx - 20, cy + R * 0.7], [cx + 25, cy + R * 0.7], [cx + 5, cy + R * 1.05], [cx + 30, cy + R * 1.05], [cx - 25, cy + R * 1.6], [cx - 5, cy + R * 1.15], [cx - 30, cy + R * 1.15]], '#ffd93b', { smooth: false, glow: '#fff0a0' }); }
      if (f.rain) for (let k = 0; k < 4; k++) oval(ctx, d, cx - R * 0.6 + k * R * 0.4, cy + R * 0.95 + (k % 2) * 18, 7, 12, f.rain, { line: d.lw * 0.4 });
      if (f.sun) { oval(ctx, d, cx + R * 0.75, cy - R * 0.7, R * 0.4, R * 0.4, '#ffd23f', { glow: '#ffe680' }); }
      faceY = cy + R * 0.05; faceR = R * 0.75;
      break;
    }
    case 'orb': case 'eye': case 'galaxy': case 'globe': {
      if (f.ring || v === 'galaxy') { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.45, R * 0.35, -0.3, Math.PI, TAU); ctx.lineWidth = 14; ctx.strokeStyle = d.line; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = d.accent; ctx.stroke(); ctx.restore(); }
      const [b, box] = E(cx, cy, R, R);
      paint(ctx, d, b, col, box, { glow: glow || (v === 'galaxy' ? '#b48cff' : null) });
      clipTo(ctx, b, () => {
        if (f.swirl || v === 'galaxy') { ctx.strokeStyle = K.rgba(d.accent, 0.8); ctx.lineWidth = 7; ctx.beginPath(); for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = 6 + t * R * 0.075; const x = cx + Math.cos(t) * r; const y = cy + Math.sin(t) * r * 0.8; if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
        if (v === 'galaxy') for (let k = 0; k < 16; k++) sparkle(ctx, cx - R + d.r() * R * 2, cy - R + d.r() * R * 2, 4 + d.r() * 6);
        if (v === 'globe') { ctx.fillStyle = '#4fae4c'; for (const [ox, oy, rx, ry] of [[-0.35, -0.3, 0.4, 0.3], [0.35, 0.25, 0.35, 0.45], [-0.2, 0.5, 0.3, 0.2]]) { ctx.beginPath(); ctx.ellipse(cx + ox * R, cy + oy * R, rx * R, ry * R, 0.4, 0, TAU); ctx.fill(); } }
      });
      if (f.ring || v === 'galaxy') { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.45, R * 0.35, -0.3, 0, Math.PI); ctx.lineWidth = 14; ctx.strokeStyle = d.line; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = d.accent; ctx.stroke(); ctx.restore(); }
      if (v === 'eye') { clipTo(ctx, b, () => K.eye(ctx, d, cx, cy, R * 0.75, { look: [0, 0], fierce: d.st === 2 ? 0.5 : 0 })); ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke(); H.front(a); return a; }
      break;
    }
    case 'crystal': {
      const pts = [[cx, cy - R * 1.25], [cx + R * 0.75, cy - R * 0.45], [cx + R * 0.6, cy + R * 0.7], [cx, cy + R * 1.1], [cx - R * 0.6, cy + R * 0.7], [cx - R * 0.75, cy - R * 0.45]];
      if (f.cluster) for (const s of [-1, 1]) shape(ctx, d, [[cx + s * R * 0.6, cy + R * 0.9], [cx + s * R * 1.25, cy - R * 0.2], [cx + s * R * 1.35, cy + R * 0.3], [cx + s * R * 0.9, cy + R * 1.0]], tone(col, { h: s * 20, l: -0.06 }), { smooth: false, glow });
      const [b, box] = K.poly(pts, false);
      paint(ctx, d, b, col, box, { glow: glow || K.rgba(col, 0.8) });
      for (const [p, q] of [[pts[0], [cx, cy + R * 0.2]], [pts[1], [cx, cy + R * 0.2]], [pts[5], [cx, cy + R * 0.2]], [[cx, cy + R * 0.2], pts[3]]]) stroke(ctx, d, [p, q], { w: d.lw * 0.4, alpha: 0.5 });
      faceY = cy + R * 0.15; faceR = R * 0.65;
      break;
    }
    case 'snowflake': {
      for (let k = 0; k < 6; k++) { const ang = k * Math.PI / 3; const ex = cx + Math.cos(ang) * R * 1.35; const ey = cy + Math.sin(ang) * R * 1.35; limb(ctx, d, [[cx, cy], [ex, ey]], 26, 14, col, { gloss: false }); for (const s of [-1, 1]) { const m = [cx + Math.cos(ang) * R * 0.95, cy + Math.sin(ang) * R * 0.95]; limb(ctx, d, [m, [m[0] + Math.cos(ang + s * 0.8) * 40, m[1] + Math.sin(ang + s * 0.8) * 40]], 14, 8, col, { gloss: false }); } }
      oval(ctx, d, cx, cy, R * 0.62, R * 0.62, col, { glow: '#dff8ff' });
      faceR = R * 0.55;
      break;
    }
    case 'cube': {
      const s = R * 0.85;
      shape(ctx, d, [[cx - s, cy - s * 0.5], [cx, cy - s], [cx + s, cy - s * 0.5], [cx + s, cy + s * 0.6], [cx, cy + s * 1.1], [cx - s, cy + s * 0.6]], col, { smooth: false, glow: '#dff8ff' });
      shape(ctx, d, [[cx - s, cy - s * 0.5], [cx, cy - s], [cx + s, cy - s * 0.5], [cx, cy]], tone(col, { l: 0.08 }), { smooth: false, line: d.lw * 0.6 });
      stroke(ctx, d, [[cx, cy], [cx, cy + s * 1.1]], { w: d.lw * 0.6 });
      faceY = cy + s * 0.4; faceR = s * 0.6;
      break;
    }
    case 'star': {
      const pts = []; for (let k = 0; k < 10; k++) { const ang = -Math.PI / 2 + k * Math.PI / 5; const r = k % 2 ? R * 0.55 : R * 1.25; pts.push([cx + Math.cos(ang) * r, cy + 10 + Math.sin(ang) * r]); }
      if (f.trail) for (let k = 0; k < 3; k++) limb(ctx, d, [[cx + 30, cy + 10 + (k - 1) * 30], [cx + 230, cy - 120 + (k - 1) * 30]], 36 - k * 6, 2, k === 1 ? d.accent : d.second, { line: 0, alpha: 0.75, capEnd: false });
      const [b, box] = K.poly(pts, true);
      paint(ctx, d, b, col, box, { glow: glow || '#fff3a0' });
      faceY = cy + 20; faceR = R * 0.7;
      break;
    }
    case 'sun': {
      for (let k = 0; k < 12; k++) { const ang = k * Math.PI / 6; shape(ctx, d, [[cx + Math.cos(ang - 0.18) * R * 0.9, cy + Math.sin(ang - 0.18) * R * 0.9], [cx + Math.cos(ang) * R * 1.45, cy + Math.sin(ang) * R * 1.45], [cx + Math.cos(ang + 0.18) * R * 0.9, cy + Math.sin(ang + 0.18) * R * 0.9]], k % 2 ? '#ffb020' : '#ffd23f', { smooth: false, gloss: false }); }
      oval(ctx, d, cx, cy, R, R, col, { glow: '#ffe680' });
      break;
    }
    case 'moon': {
      const [b, box] = [c => { c.arc(cx, cy, R * 1.1, Math.PI * 0.35, Math.PI * 1.65); c.arc(cx + R * 0.55, cy - R * 0.1, R * 0.8, Math.PI * 1.45, Math.PI * 0.55, true); c.closePath(); }, [cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2]];
      paint(ctx, d, b, col, box, { glow: glow || '#e8e4ff' });
      faceY = cy + 5; faceR = R * 0.55; faceOpts = { facing: 'left', eyeY: -0.1, mouthY: 0.5 };
      const fx = cx - R * 0.45;
      face(ctx, d, fx, faceY, faceR, faceOpts);
      H.front(a); return a;
    }
    case 'drop': case 'wave': {
      const pts = v === 'wave' ? [[cx - R * 1.1, cy + R * 0.9], [cx - R * 1.0, cy - R * 0.2], [cx - R * 0.3, cy - R * 1.1], [cx + R * 0.7, cy - R * 1.0], [cx + R * 1.05, cy - R * 0.35], [cx + R * 0.5, cy - R * 0.5], [cx + R * 0.3, cy - R * 0.05], [cx + R * 1.1, cy + R * 0.9]] : [[cx, cy - R * 1.45], [cx + R * 0.75, cy - R * 0.1], [cx + R * 0.9, cy + R * 0.45], [cx, cy + R * 1.0], [cx - R * 0.9, cy + R * 0.45], [cx - R * 0.75, cy - R * 0.1]];
      const [b, box] = K.poly(pts, true);
      paint(ctx, d, b, col, box, { alpha: 0.95, glow });
      faceY = cy + R * 0.2; faceR = R * 0.75;
      break;
    }
    case 'tornado': {
      for (let k = 0; k < 6; k++) { const y = cy - R + k * R * 0.42; const w = R * (1.3 - k * 0.18); oval(ctx, d, cx + Math.sin(k) * 18, y, w, R * 0.22, k % 2 ? col : tone(col, { l: -0.06 }), { gloss: false }); }
      faceY = cy - R * 0.25; faceR = R * 0.7;
      break;
    }
    case 'snowman': {
      oval(ctx, d, cx, cy + R * 0.85, R * 0.95, R * 0.8, col);
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * R * 0.6, cy + R * 0.3], [cx + s * R * 1.25, cy - R * 0.15], [cx + s * R * 1.4, cy - R * 0.4]], 10, 5, '#7a5230', { gloss: false });
      oval(ctx, d, cx, cy - R * 0.25, R * 0.72, R * 0.68, col);
      shape(ctx, d, [[cx - R * 0.6, cy + R * 0.25], [cx + R * 0.6, cy + R * 0.25], [cx + R * 0.55, cy + R * 0.45], [cx + R * 0.9, cy + R * 0.95], [cx + R * 0.65, cy + R * 0.95], [cx + R * 0.3, cy + R * 0.5], [cx - R * 0.55, cy + R * 0.48]], f.scarf || '#e0485a', { smooth: true });
      for (let k = 0; k < 3; k++) oval(ctx, d, cx, cy + R * (0.7 + k * 0.25), 8, 8, '#2d2438', { line: 0 });
      shape(ctx, d, [[cx - 6, cy - R * 0.18], [cx - 50, cy - R * 0.08], [cx - 6, cy - R * 0.03]], '#f58a2c', { smooth: false, line: d.lw * 0.5 });
      faceY = cy - R * 0.3; faceR = R * 0.62; faceOpts = { facing: 'front', eyeY: -0.15, mouthY: 0.4 };
      break;
    }
    case 'balloon': {
      stroke(ctx, d, [[cx, cy + R * 1.0], [cx + 20, cy + R * 1.4], [cx - 10, cy + R * 1.8]], { w: 3 });
      shape(ctx, d, [[cx - 12, cy + R * 1.05], [cx + 12, cy + R * 1.05], [cx, cy + R * 0.92]], col, { smooth: false });
      const [b, box] = K.poly([[cx, cy - R * 1.1], [cx + R * 0.85, cy - R * 0.45], [cx + R * 0.55, cy + R * 0.7], [cx, cy + R * 0.98], [cx - R * 0.55, cy + R * 0.7], [cx - R * 0.85, cy - R * 0.45]], true);
      paint(ctx, d, b, col, box);
      if (f.gondola) shape(ctx, d, [[cx - 40, cy + R * 1.35], [cx + 40, cy + R * 1.35], [cx + 30, cy + R * 1.65], [cx - 30, cy + R * 1.65]], '#9b6b3a', { smooth: false });
      break;
    }
    case 'kite': {
      for (let k = 0; k < 3; k++) { const p = [cx + 40 + k * 45, cy + R + 40 + (k % 2) * 30]; shape(ctx, d, [[p[0] - 16, p[1] - 10], [p[0] + 16, p[1] + 10], [p[0] + 16, p[1] - 10], [p[0] - 16, p[1] + 10]], k % 2 ? d.accent : d.second, { smooth: false, gloss: false }); }
      stroke(ctx, d, [[cx, cy + R * 1.1], [cx + 60, cy + R * 1.35], [cx + 140, cy + R * 1.5]], { w: 3 });
      shape(ctx, d, [[cx, cy - R * 1.2], [cx + R * 0.85, cy - R * 0.1], [cx, cy + R * 1.15], [cx - R * 0.85, cy - R * 0.1]], col, { smooth: false });
      clipTo(ctx, K.poly([[cx, cy - R * 1.2], [cx + R * 0.85, cy - R * 0.1], [cx, cy + R * 1.15], [cx - R * 0.85, cy - R * 0.1]])[0], () => { ctx.fillStyle = K.rgba(d.second, 0.85); ctx.fillRect(cx, cy - R * 1.2, R, R * 1.1); ctx.fillRect(cx - R, cy - R * 0.1, R, R * 1.3); });
      stroke(ctx, d, [[cx, cy - R * 1.2], [cx, cy + R * 1.15]], { w: d.lw * 0.5 });
      stroke(ctx, d, [[cx - R * 0.85, cy - R * 0.1], [cx + R * 0.85, cy - R * 0.1]], { w: d.lw * 0.5 });
      faceY = cy - R * 0.1; faceR = R * 0.55;
      break;
    }
    case 'ufo': {
      oval(ctx, d, cx, cy - R * 0.2, R * 0.6, R * 0.55, 'rgba(190,240,255,0.85)', { alpha: 0.9 });
      oval(ctx, d, cx, cy + R * 0.2, R * 1.35, R * 0.38, col);
      for (let k = -2; k <= 2; k++) oval(ctx, d, cx + k * R * 0.45, cy + R * 0.28, 10, 10, '#ffe66b', { line: d.lw * 0.4, glow: '#fff3a0' });
      const g = ctx.createLinearGradient(cx, cy + R * 0.5, cx, GROUND); g.addColorStop(0, 'rgba(180,255,230,0.45)'); g.addColorStop(1, 'rgba(180,255,230,0)');
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - R * 0.4, cy + R * 0.5); ctx.lineTo(cx + R * 0.4, cy + R * 0.5); ctx.lineTo(cx + R * 0.9, GROUND); ctx.lineTo(cx - R * 0.9, GROUND); ctx.closePath(); ctx.fill(); ctx.restore();
      faceY = cy - R * 0.2; faceR = R * 0.45;
      break;
    }
    default: oval(ctx, d, cx, cy, R, R, col, { glow });
  }
  H.head(a);
  face(ctx, d, cx, faceY, faceR, faceOpts);
  H.front(a);
  return a;
}

function flameAt(ctx, d, x, y, s, { color = '#ff8a2a', core = '#ffe27a' } = {}) {
  const pts = [[x - s * 0.45, y], [x - s * 0.5, y - s * 0.55], [x - s * 0.2, y - s * 0.5], [x - s * 0.15, y - s * 1.1], [x + s * 0.15, y - s * 0.6], [x + s * 0.4, y - s * 0.85], [x + s * 0.45, y - s * 0.2], [x + s * 0.3, y + s * 0.15], [x, y + s * 0.25]];
  const [b, box] = K.poly(pts, true);
  paint(ctx, { ...d, line: tone(color, { l: -0.3 }) }, b, color, box, { gloss: false, shade: 0, glow: '#ffb347', line: d.lw * 0.6 });
  const inner = pts.map(([px, py]) => [x + (px - x) * 0.55, y + (py - y) * 0.55 + s * 0.08]);
  const [b2, box2] = K.poly(inner, true);
  paint(ctx, d, b2, core, box2, { line: 0, gloss: false, shade: 0 });
}

// ── Plantas ──
function plant(ctx, d, H) {
  const f = d.f; const v = f.variant || 'flower';
  const cx = 256;
  const a = { head: [cx, 230, 80], top: [cx, 140], back: [cx + 60, 200], tail: [cx + 80, 380], forehead: [cx, 200], side: [cx + 60, 330], ground: GROUND, w: 300 };
  H.back(a);
  const stem = f.stemColor || '#5fb74f';
  const feet = (x, c = tone(stem, { l: -0.1 })) => { for (const s of [-1, 1]) limb(ctx, d, [[x + s * 22, GROUND - 40], [x + s * 30, GROUND - 6], [x + s * 50, GROUND - 4]], 22, 14, c, { gloss: false }); };
  switch (v) {
    case 'flower': {
      feet(cx);
      oval(ctx, d, cx, 370, 52, 58, stem);
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * 40, 350], [cx + s * 95, 320], [cx + s * 120, 360]], 1, 22, stem, { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
      const petals = f.petals || 6; const pr = 62 + d.st * 10;
      for (let k = 0; k < petals; k++) {
        const ang = (k / petals) * TAU - Math.PI / 2; const px = cx + Math.cos(ang) * pr; const py = 225 + Math.sin(ang) * pr;
        const pc = k % 2 && f.petal2 ? f.petal2 : (f.petalColor || d.second);
        oval(ctx, d, px, py, f.thin ? 24 : 40, f.thin ? 48 : 46, pc, { rot: ang + Math.PI / 2, gloss: false });
      }
      oval(ctx, d, cx, 228, 66, 62, f.centerColor || '#ffd86a');
      a.head = [cx, 228, 62];
      break;
    }
    case 'mushroom': {
      feet(cx, '#e9dcc5');
      oval(ctx, d, cx, 355, 62, 78, f.stemColor || '#f3e7cf');
      const [b, box] = [c => { c.moveTo(cx - 140, 270); c.bezierCurveTo(cx - 150, 120, cx + 150, 120, cx + 140, 270); c.quadraticCurveTo(cx, 300, cx - 140, 270); c.closePath(); }, [cx - 150, 150, 300, 150]];
      paint(ctx, d, b, f.capColor || d.skin, box);
      clipTo(ctx, b, () => { for (const [ox, oy, r] of [[-70, 215, 22], [0, 180, 26], [70, 220, 20], [-20, 245, 14], [100, 255, 12]]) { ctx.beginPath(); ctx.arc(cx + ox, oy, r, 0, TAU); ctx.fillStyle = f.dotColor || '#fff6e6'; ctx.fill(); } });
      ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      face(ctx, d, cx, 350, 60, { facing: 'front', eyeY: -0.15, mouthY: 0.4 });
      Object.assign(a, { head: [cx, 230, 120], top: [cx, 150], back: [cx + 80, 180] });
      H.front(a); return a;
    }
    case 'cactus': {
      feet(cx, '#c7864a');
      const col = d.skin;
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * 50, 330], [cx + s * 110, 330], [cx + s * 110, 250]], 44, 40, tone(col, { l: s > 0 ? -0.08 : 0 }));
      const [b, box] = K.poly([[cx - 62, GROUND - 30], [cx - 66, 200], [cx, 140], [cx + 66, 200], [cx + 62, GROUND - 30]], true);
      paint(ctx, d, b, col, box);
      for (let k = -1; k <= 1; k++) stroke(ctx, d, [[cx + k * 30, 175], [cx + k * 34, 300], [cx + k * 30, GROUND - 40]], { w: d.lw * 0.4, alpha: 0.5 });
      for (let k = 0; k < 14; k++) { const px = cx - 55 + d.r() * 110; const py = 170 + d.r() * 250; stroke(ctx, d, [[px, py], [px - 8, py - 6]], { w: 3, color: '#fff5d6' }); }
      if (d.st >= 1 || f.flowerTop) for (let k = 0; k < 5; k++) { const ang = k * TAU / 5; oval(ctx, d, cx + Math.cos(ang) * 18, 140 + Math.sin(ang) * 18, 16, 16, f.petalColor || '#ff6fa8', { gloss: false }); }
      face(ctx, d, cx, 240, 60, { facing: 'front', eyeY: 0, mouthY: 0.5 });
      Object.assign(a, { head: [cx, 240, 66], top: [cx, 140] });
      H.front(a); return a;
    }
    case 'tree': case 'pine': case 'stump': {
      const bark = f.barkColor || '#8a5a35';
      feet(cx, tone(bark, { l: -0.08 }));
      if (v !== 'stump') for (const s of [-1, 1]) limb(ctx, d, [[cx + s * 45, 320], [cx + s * 100, 280], [cx + s * 125, 230]], 20, 8, tone(bark, { l: s > 0 ? -0.08 : 0 }), { gloss: false });
      const top = v === 'stump' ? 300 : 230;
      const [b, box] = K.poly([[cx - 70, GROUND - 20], [cx - 60, top], [cx + 60, top], [cx + 70, GROUND - 20]], true);
      paint(ctx, d, b, bark, box);
      clipTo(ctx, b, () => { ctx.strokeStyle = tone(bark, { l: -0.15 }); ctx.lineWidth = 4; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 25, top); ctx.bezierCurveTo(cx + k * 25 + 10, top + 60, cx + k * 25 - 10, top + 120, cx + k * 25, GROUND); ctx.stroke(); } });
      if (v === 'stump') { oval(ctx, d, cx, top, 62, 20, '#d9b27c'); for (const r of [40, 22]) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, top, r, r * 0.32, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#a8784a'; ctx.stroke(); ctx.restore(); } limb(ctx, d, [[cx + 20, top - 5], [cx + 35, top - 60]], 6, 4, '#5fb74f', { gloss: false }); oval(ctx, d, cx + 50, top - 62, 20, 10, '#6fcf5f', { rot: -0.4 }); }
      else if (v === 'pine') { for (let k = 0; k < 3; k++) shape(ctx, d, [[cx - 140 + k * 28, 265 - k * 48], [cx, 150 - k * 48], [cx + 140 - k * 28, 265 - k * 48]], tone(f.leafColor || '#2f8f4a', { l: k * 0.05 }), { smooth: false }); }
      else for (const [ox, oy, r] of [[-70, 190, 60], [70, 190, 60], [0, 140, 75], [-30, 210, 55], [40, 215, 55]]) oval(ctx, d, cx + ox, oy, r, r * 0.85, f.leafColor || '#4fae4c');
      face(ctx, d, cx, v === 'stump' ? 370 : 330, 60, { facing: 'front', eyeY: -0.1, mouthY: 0.45 });
      Object.assign(a, { head: [cx, 330, 70], top: [cx, v === 'stump' ? 280 : 110], back: [cx + 70, 160] });
      H.front(a); return a;
    }
    case 'carrot': {
      for (let k = -2; k <= 2; k++) limb(ctx, d, [[cx + k * 10, 175], [cx + k * 35, 95], [cx + k * 45, 70]], 1, 22, '#4fae4c', { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
      const [b, box] = K.poly([[cx - 95, 190], [cx + 95, 190], [cx + 60, 330], [cx + 10, GROUND - 4], [cx - 30, 340], [cx - 80, 280]], true);
      paint(ctx, d, b, f.rootColor || '#f08a3a', box);
      for (let k = 0; k < 4; k++) stroke(ctx, d, [[cx - 60 + k * 10, 230 + k * 35], [cx - 25 + k * 12, 232 + k * 35]], { w: 3 });
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * 70, 250], [cx + s * 125, 230], [cx + s * 140, 270]], 14, 8, f.rootColor || '#f08a3a', { gloss: false });
      face(ctx, d, cx, 245, 70, { facing: 'front', open: true, eyeY: -0.1, mouthY: 0.45 });
      Object.assign(a, { head: [cx, 245, 80], top: [cx, 100] });
      H.front(a); return a;
    }
    case 'puff': {
      feet(cx);
      limb(ctx, d, [[cx, GROUND - 40], [cx - 10, 300], [cx, 260]], 26, 20, stem, { gloss: false });
      for (const s of [-1, 1]) limb(ctx, d, [[cx, 360], [cx + s * 80, 330], [cx + s * 100, 370]], 1, 19, stem, { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
      for (let k = 0; k < 28; k++) { const ang = k / 28 * TAU; const ex = cx + Math.cos(ang) * 115; const ey = 210 + Math.sin(ang) * 110; stroke(ctx, d, [[cx + Math.cos(ang) * 60, 210 + Math.sin(ang) * 60], [ex, ey]], { w: 3, color: '#e6e6f0' }); oval(ctx, d, ex, ey, 6, 6, '#ffffff', { line: d.lw * 0.3, gloss: false, shade: 0 }); }
      oval(ctx, d, cx, 210, 72, 70, f.puffColor || '#fbfbff');
      a.head = [cx, 210, 70];
      break;
    }
    case 'coral': {
      for (const [s, h] of [[-1, 1], [1, 0.85], [0, 1.2]]) limb(ctx, d, [[cx + s * 40, 330], [cx + s * 80, 260 - h * 30], [cx + s * 95, 180 - h * 50]], 38, 22, tone(d.skin, { l: s * 0.04 }));
      oval(ctx, d, cx, 345, 95, 85, d.skin);
      for (let k = 0; k < 7; k++) oval(ctx, d, cx - 70 + d.r() * 140, 300 + d.r() * 90, 6, 6, d.belly, { line: 0, gloss: false, shade: 0 });
      face(ctx, d, cx, 340, 75, { facing: 'front', eyeY: -0.1, mouthY: 0.4 });
      Object.assign(a, { head: [cx, 340, 80], top: [cx, 150] });
      H.front(a); return a;
    }
  }
  H.head(a);
  face(ctx, d, a.head[0], a.head[1], a.head[2], { facing: 'front', eyeY: -0.05, mouthY: 0.42 });
  H.front(a);
  return a;
}

// ── Golens, objetos animados e máquinas ──
function golem(ctx, d, H) {
  const f = d.f; const v = f.variant || 'rock';
  const cx = 256;
  const a = { head: [cx, 230, 70], top: [cx, 150], back: [cx + 70, 220], tail: [cx + 100, 380], forehead: [cx, 205], side: [cx + 70, 300], ground: GROUND, w: 320 };
  H.back(a);
  const col = d.skin;
  const legs = (c = tone(col, { l: -0.08 }), w = 46) => { for (const s of [1, -1]) { limb(ctx, d, [[cx + s * 50, 370], [cx + s * 56, GROUND - 18]], w, w * 0.95, s > 0 ? tone(c, { l: -0.05 }) : c, { gloss: false }); oval(ctx, d, cx + s * 56 - 8, GROUND - 12, w * 0.75, 16, tone(c, { l: -0.08 }), { gloss: false }); } };
  const arms = (c = col, w = 44, rock = false) => { for (const s of [1, -1]) { const cc = s > 0 ? tone(c, { l: -0.08 }) : c; limb(ctx, d, [[cx + s * 95, 260], [cx + s * 145, 300], [cx + s * 140, 360]], w, w * 0.9, cc, { gloss: false }); oval(ctx, d, cx + s * 142, 375, w * (rock ? 0.85 : 0.7), w * (rock ? 0.75 : 0.62), cc); } };
  switch (v) {
    case 'rock': case 'mountain': {
      legs(col, 50);
      arms(col, 50, true);
      const pts = [[cx - 120, 390], [cx - 135, 280], [cx - 90, 190], [cx - 20, 150], [cx + 70, 165], [cx + 130, 240], [cx + 128, 370], [cx + 60, 400], [cx - 50, 405]];
      const [b, box] = K.poly(pts, true);
      paint(ctx, d, b, col, box);
      clipTo(ctx, b, () => {
        ctx.strokeStyle = K.rgba(d.line, 0.6); ctx.lineWidth = 4;
        for (const c of [[[cx - 60, 200], [cx - 40, 250], [cx - 70, 300]], [[cx + 60, 330], [cx + 90, 360], [cx + 80, 400]], [[cx + 30, 180], [cx + 50, 210]]]) { ctx.beginPath(); ctx.moveTo(...c[0]); for (const p of c.slice(1)) ctx.lineTo(...p); ctx.stroke(); }
        if (v === 'mountain') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx - 100, 200); ctx.lineTo(cx - 20, 145); ctx.lineTo(cx + 80, 165); ctx.lineTo(cx + 60, 200); ctx.lineTo(cx + 20, 185); ctx.lineTo(cx - 20, 210); ctx.lineTo(cx - 60, 195); ctx.closePath(); ctx.fill(); }
        if (f.ore) for (let k = 0; k < 5; k++) { ctx.fillStyle = f.ore; ctx.beginPath(); const px = cx - 90 + d.r() * 180; const py = 220 + d.r() * 150; ctx.moveTo(px, py - 12); ctx.lineTo(px + 10, py); ctx.lineTo(px, py + 12); ctx.lineTo(px - 10, py); ctx.closePath(); ctx.fill(); }
      });
      ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      if (f.moss) for (const [ox, oy] of [[-70, 185], [40, 160]]) oval(ctx, d, cx + ox, oy, 34, 14, '#5fb74f', { gloss: false });
      H.head(a);
      face(ctx, d, cx - 5, 255, 62, { facing: 'front', eyeY: -0.05, mouthY: 0.45 });
      break;
    }
    case 'brick': case 'robot': case 'battery': case 'bolt': {
      const metal = v !== 'brick' || f.metal;
      legs(tone(col, { l: -0.1 }), v === 'bolt' ? 26 : 40);
      arms(col, v === 'bolt' ? 26 : 38);
      if (v === 'battery') {
        shape(ctx, d, [[cx - 85, 180], [cx + 85, 180], [cx + 85, 400], [cx - 85, 400]], col, { smooth: false });
        shape(ctx, d, [[cx - 85, 330], [cx + 85, 330], [cx + 85, 400], [cx - 85, 400]], '#3b3550', { smooth: false });
        shape(ctx, d, [[cx - 30, 160], [cx + 30, 160], [cx + 30, 182], [cx - 30, 182]], '#c9ccd6', { smooth: false });
        shape(ctx, d, [[cx + 10, 335], [cx - 18, 368], [cx + 2, 368], [cx - 10, 395], [cx + 22, 360], [cx + 2, 360]], '#ffd93b', { smooth: false, line: d.lw * 0.4 });
        face(ctx, d, cx, 250, 62, { facing: 'front', eyeY: -0.05, mouthY: 0.42 });
        Object.assign(a, { head: [cx, 250, 80], top: [cx, 160] });
        break;
      }
      if (v === 'bolt') {
        shape(ctx, d, [[cx - 30, 260], [cx + 30, 260], [cx + 30, 400], [cx - 30, 400]], col, { smooth: false });
        for (let k = 0; k < 6; k++) stroke(ctx, d, [[cx - 30, 275 + k * 22], [cx + 30, 285 + k * 22]], { w: d.lw * 0.5 });
        const hex = []; for (let k = 0; k < 6; k++) { const ang = k * Math.PI / 3; hex.push([cx + Math.cos(ang) * 105, 205 + Math.sin(ang) * 80]); }
        shape(ctx, d, hex, tone(col, { l: 0.05 }), { smooth: false });
        face(ctx, d, cx, 205, 70, { facing: 'front', eyeY: -0.05, mouthY: 0.45 });
        Object.assign(a, { head: [cx, 205, 90], top: [cx, 125] });
        break;
      }
      const [b, box] = K.poly([[cx - 100, 190], [cx + 100, 190], [cx + 108, 395], [cx - 108, 395]], true);
      paint(ctx, d, b, col, box);
      if (metal) for (const [px, py] of [[cx - 80, 210], [cx + 80, 210], [cx - 85, 375], [cx + 85, 375]]) oval(ctx, d, px, py, 7, 7, tone(col, { l: 0.15 }), { line: d.lw * 0.4 });
      if (v === 'robot') {
        shape(ctx, d, [[cx - 55, 300], [cx + 55, 300], [cx + 55, 360], [cx - 55, 360]], '#2d2b45', { smooth: false, line: d.lw * 0.6 });
        for (let k = 0; k < 3; k++) oval(ctx, d, cx - 30 + k * 30, 330, 9, 9, ['#ff5d5d', '#ffd93b', '#5dff9a'][k], { line: 0, glow: '#ffffff' });
        limb(ctx, d, [[cx, 190], [cx + 6, 140]], 8, 6, '#c9ccd6', { gloss: false });
        oval(ctx, d, cx + 6, 135, 14, 14, '#ff5d5d', { glow: '#ff9d9d' });
        if (f.furnace) { const g = ctx.createRadialGradient(cx, 330, 4, cx, 330, 50); g.addColorStop(0, '#fff2a0'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(cx - 60, 280, 120, 100); ctx.restore(); }
      } else for (let k = 0; k < 2; k++) stroke(ctx, d, [[cx - 100, 260 + k * 60], [cx + 100, 260 + k * 60]], { w: d.lw * 0.45, alpha: 0.6 });
      face(ctx, d, cx, 245, 60, { facing: 'front', eyeY: -0.05, mouthY: 0.45 });
      Object.assign(a, { head: [cx, 245, 80], top: [cx, v === 'robot' ? 125 : 190] });
      break;
    }
    case 'gear': {
      const R = 120;
      const pts = []; for (let k = 0; k < 24; k++) { const ang = k * TAU / 24; const r = k % 2 ? R : R * 1.18; pts.push([cx + Math.cos(ang) * r, 250 + Math.sin(ang) * r]); }
      shape(ctx, d, pts, col, { smooth: false });
      oval(ctx, d, cx, 250, R * 0.78, R * 0.78, tone(col, { l: 0.06 }));
      if (f.core) oval(ctx, d, cx, 250, 26, 26, f.core, { glow: f.core });
      face(ctx, d, cx, 250, 80, { facing: 'front', eyeY: -0.1, mouthY: 0.45 });
      Object.assign(a, { head: [cx, 250, R], top: [cx, 250 - R * 1.2], float: true });
      break;
    }
    case 'armor': {
      for (const s of [1, -1]) { oval(ctx, d, cx + s * 150, 330, 40, 34, s > 0 ? tone(col, { l: -0.08 }) : col); shape(ctx, d, [[cx + s * 120, 330], [cx + s * 175, 330], [cx + s * 165, 380], [cx + s * 130, 380]], s > 0 ? tone(col, { l: -0.08 }) : col, { smooth: true }); }
      if (f.wisp) { const g = ctx.createRadialGradient(cx, 380, 10, cx, 380, 140); g.addColorStop(0, K.rgba(f.wisp, 0.6)); g.addColorStop(1, K.rgba(f.wisp, 0)); ctx.save(); ctx.fillStyle = g; ctx.fillRect(cx - 160, 280, 320, 200); ctx.restore(); }
      shape(ctx, d, [[cx - 100, 270], [cx + 100, 270], [cx + 80, 390], [cx, 420], [cx - 80, 390]], col, { smooth: true });
      stroke(ctx, d, [[cx, 280], [cx, 410]], { w: d.lw * 0.5 });
      if (f.emblem) oval(ctx, d, cx, 330, 20, 24, f.emblem, { line: d.lw * 0.5 });
      // elmo
      const [hb, hbox] = K.poly([[cx - 78, 250], [cx - 82, 170], [cx, 120], [cx + 82, 170], [cx + 78, 250]], true);
      paint(ctx, d, hb, tone(col, { l: 0.04 }), hbox);
      shape(ctx, d, [[cx - 62, 195], [cx + 62, 195], [cx + 56, 222], [cx - 56, 222]], '#1d1830', { smooth: false, line: d.lw * 0.6 });
      for (const s of [-1, 1]) oval(ctx, d, cx + s * 28, 208, 12, 7, f.eyeGlow || d.iris, { line: 0, glow: f.eyeGlow || d.iris, shade: 0 });
      if (f.plume) limb(ctx, d, [[cx, 120], [cx + 60, 80], [cx + 120, 110]], 26, 8, f.plume, { gloss: false });
      Object.assign(a, { head: [cx, 190, 80], top: [cx, 115] });
      H.front(a); return a;
    }
    case 'blade': {
      const curve = f.katana ? 40 : 0;
      const [b, box] = [c => { c.moveTo(cx - 34, 250); c.lineTo(cx + 34, 250); c.quadraticCurveTo(cx + 40 + curve, 340, cx + 6 + curve, GROUND - 10); c.quadraticCurveTo(cx - 34 + curve * 0.5, 340, cx - 34, 250); c.closePath(); }, [cx - 40, 250, 80 + curve, 190]];
      paint(ctx, d, b, f.bladeColor || '#d7dde8', box, { glow: f.edgeGlow });
      stroke(ctx, d, [[cx, 260], [cx + 4 + curve * 0.6, 360], [cx + 6 + curve, GROUND - 20]], { w: 3, color: '#ffffff', alpha: 0.8 });
      shape(ctx, d, [[cx - 120, 220], [cx + 120, 220], [cx + 100, 255], [cx - 100, 255]], f.guardColor || '#e5b84a', { smooth: true });
      limb(ctx, d, [[cx, 215], [cx, 140]], 34, 30, f.gripColor || '#4a3560');
      for (let k = 0; k < 4; k++) stroke(ctx, d, [[cx - 15, 205 - k * 18], [cx + 15, 195 - k * 18]], { w: 3, color: '#e5b84a' });
      oval(ctx, d, cx, 128, 22, 22, f.gem || d.accent, { glow: f.gem || d.accent });
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * 100, 238], [cx + s * 150, 290], [cx + s * 140, 330]], 22, 18, tone(f.guardColor || '#e5b84a', { l: s > 0 ? -0.1 : 0 }), { gloss: false });
      face(ctx, d, cx, 238, 44, { facing: 'front', eyeY: -0.05, mouthY: 99, eyeSize: 14 });
      Object.assign(a, { head: [cx, 238, 60], top: [cx, 110] });
      H.front(a); return a;
    }
    case 'volcano': {
      legs(tone(col, { l: -0.1 }), 48);
      arms(col, 44, true);
      const [b, box] = K.poly([[cx - 145, GROUND - 30], [cx - 55, 180], [cx + 55, 180], [cx + 145, GROUND - 30]], true);
      paint(ctx, d, b, col, box);
      clipTo(ctx, b, () => { ctx.fillStyle = '#ff7a1a'; for (const x of [-30, 20]) { ctx.beginPath(); ctx.moveTo(cx + x - 12, 180); ctx.quadraticCurveTo(cx + x + 5, 240, cx + x - 5, 270); ctx.quadraticCurveTo(cx + x + 15, 240, cx + x + 12, 180); ctx.fill(); } });
      ctx.beginPath(); b(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      oval(ctx, d, cx, 182, 56, 16, '#ff5a1a', { glow: '#ffb347' });
      flameAt(ctx, d, cx, 175, 70 + d.st * 20);
      face(ctx, d, cx, 320, 60, { facing: 'front', eyeY: -0.1, mouthY: 0.42 });
      Object.assign(a, { head: [cx, 320, 80], top: [cx, 110] });
      break;
    }
    case 'hourglass': {
      const R = 105;
      for (const y of [150, 380]) shape(ctx, d, [[cx - R, y - 16], [cx + R, y - 16], [cx + R, y + 16], [cx - R, y + 16]], '#c79a4a', { smooth: false });
      const [b, box] = K.poly([[cx - R * 0.85, 165], [cx + R * 0.85, 165], [cx + 10, 265], [cx + R * 0.85, 365], [cx - R * 0.85, 365], [cx - 10, 265]], true);
      paint(ctx, d, b, 'rgba(210,240,255,0.7)', box, { glow: '#e0f4ff' });
      clipTo(ctx, b, () => { ctx.fillStyle = '#f1cf72'; ctx.fillRect(cx - R, 300, R * 2, 70); ctx.fillRect(cx - 5, 260, 10, 50); ctx.beginPath(); ctx.ellipse(cx, 200, R * 0.6, 20, 0, 0, TAU); ctx.fill(); });
      for (const s of [-1, 1]) limb(ctx, d, [[cx + s * R, 140], [cx + s * R, 392]], 14, 14, '#9c7434', { gloss: false });
      face(ctx, d, cx, 215, 50, { facing: 'front', eyeY: 0, mouthY: 0.45 });
      Object.assign(a, { head: [cx, 215, 70], top: [cx, 130], float: true });
      break;
    }
    case 'statue': {
      return null; // tratado como bípede de pedra (ver design)
    }
  }
  H.front(a);
  return a;
}

module.exports = { insect, crab, mollusk, spirit, plant, golem, flameAt };
