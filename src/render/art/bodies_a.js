'use strict';
// Corpos dos primais animais: quadrúpedes, bípedes, aves, peixes e serpentes.
// Cada corpo calcula seus pontos de encaixe (cabeça, costas, cauda...) e chama os ganchos
// H.back (atrás do corpo), H.head (atrás da cabeça) e H.front (por cima de tudo) para os enfeites de elemento.
const K = require('./kit');
const { oval, shape, limb, stroke, taper, paint, E, clipTo, face, tone, TAU } = K;
const GROUND = 448;

// ── partes comuns ──
function leg(ctx, d, x, top, w, color, { lean = -4, paw = true, claws } = {}) {
  limb(ctx, d, [[x, top], [x + lean, GROUND - w * 0.3]], w, w * 0.92, color, { gloss: false });
  if (paw) {
    oval(ctx, d, x + lean - w * 0.12, GROUND - w * 0.22, w * 0.68, w * 0.36, tone(color, { l: 0.04 }), { gloss: false, shade: 0.3 });
    if (claws ?? d.st >= 1) for (let k = -1; k <= 1; k++) stroke(ctx, d, [[x + lean - w * 0.12 + k * w * 0.28 - w * 0.2, GROUND - w * 0.32], [x + lean - w * 0.12 + k * w * 0.28 - w * 0.12, GROUND - w * 0.05]], { w: d.lw * 0.45 });
  }
}

function pattern(ctx, d, build, box) {
  const [x, y, w, h] = box; const p = d.f.pattern; if (!p) return;
  clipTo(ctx, build, () => {
    ctx.fillStyle = K.rgba(d.mark, 0.85);
    if (p === 'spots') {
      for (let k = 0; k < 9; k++) { const px = x + w * (0.2 + d.r() * 0.7); const py = y + h * (0.1 + d.r() * 0.5); ctx.beginPath(); ctx.ellipse(px, py, w * (0.04 + d.r() * 0.05), h * (0.05 + d.r() * 0.06), d.r(), 0, TAU); ctx.fill(); }
    } else if (p === 'stripes') {
      for (let k = 0; k < 5; k++) {
        const px = x + w * (0.25 + k * 0.15);
        ctx.beginPath(); ctx.moveTo(px - 8, y - 5); ctx.quadraticCurveTo(px + 14, y + h * 0.3, px - 2, y + h * 0.62); ctx.lineTo(px + 8, y + h * 0.6); ctx.quadraticCurveTo(px + 24, y + h * 0.3, px + 10, y - 5); ctx.closePath(); ctx.fill();
      }
    } else if (p === 'saddle') {
      ctx.beginPath(); ctx.ellipse(x + w * 0.55, y + h * 0.05, w * 0.42, h * 0.38, 0, 0, TAU); ctx.fill();
    } else if (p === 'bands') {
      for (let k = 0; k < 4; k++) { ctx.fillRect(x + w * (0.2 + k * 0.2), y, w * 0.08, h); }
    } else if (p === 'diamonds') {
      for (let k = 0; k < 4; k++) { const px = x + w * (0.25 + k * 0.17); const py = y + h * 0.2; ctx.beginPath(); ctx.moveTo(px, py - 12); ctx.lineTo(px + 12, py); ctx.lineTo(px, py + 12); ctx.lineTo(px - 12, py); ctx.closePath(); ctx.fill(); }
    }
  });
}

// orelhas (desenhadas atrás da cabeça)
function ears(ctx, d, hx, hy, hr, type, { front = false } = {}) {
  if (!type || type === 'none') return;
  const inner = d.f.earInner || tone(d.belly, { h: -15, s: 0.1 });
  const far = tone(d.skin, { l: -0.07 });
  const pair = front ? [[hx - hr * 0.62, -1, d.skin], [hx + hr * 0.62, 1, d.skin]] : [[hx + hr * 0.42, 1, far], [hx - hr * 0.42, -1, d.skin]];
  for (const [ex, side, col] of pair) {
    const ey = hy - hr * 0.72;
    if (type === 'pointy') {
      shape(ctx, d, [[ex - hr * 0.3, ey + hr * 0.2], [ex + side * hr * 0.1, ey - hr * 0.62], [ex + hr * 0.3, ey + hr * 0.18]], col, { smooth: false });
      shape(ctx, d, [[ex - hr * 0.16, ey + hr * 0.12], [ex + side * hr * 0.07, ey - hr * 0.38], [ex + hr * 0.16, ey + hr * 0.1]], inner, { line: 0, gloss: false, shade: 0 });
    } else if (type === 'round' || type === 'small') {
      const r = hr * (type === 'small' ? 0.2 : 0.3);
      oval(ctx, d, ex + side * hr * 0.08, ey - r * 0.2, r, r, col, { gloss: false });
      oval(ctx, d, ex + side * hr * 0.08, ey - r * 0.1, r * 0.55, r * 0.55, inner, { line: 0, gloss: false, shade: 0 });
    } else if (type === 'long') {
      limb(ctx, d, [[ex, ey + hr * 0.15], [ex + side * hr * 0.15, ey - hr * 0.6], [ex + side * hr * 0.35, ey - hr * 1.05]], hr * 0.3, hr * 0.26, col, { gloss: false });
      limb(ctx, d, [[ex, ey + hr * 0.1], [ex + side * hr * 0.15, ey - hr * 0.55], [ex + side * hr * 0.33, ey - hr * 0.95]], hr * 0.14, hr * 0.1, inner, { line: 0, gloss: false, shade: 0 });
    } else if (type === 'droopy') {
      limb(ctx, d, [[ex + side * hr * 0.2, ey + hr * 0.15], [ex + side * hr * 0.7, ey + hr * 0.2], [ex + side * hr * 0.75, ey + hr * 0.85]], hr * 0.28, hr * 0.34, tone(col, { l: -0.08 }), { gloss: false });
    } else if (type === 'fin') {
      shape(ctx, d, [[ex - hr * 0.2, ey + hr * 0.25], [ex + side * hr * 0.45, ey - hr * 0.45], [ex + side * hr * 0.3, ey - hr * 0.05], [ex + side * hr * 0.55, ey - hr * 0.1], [ex + hr * 0.25, ey + hr * 0.3]], d.second, { smooth: true });
    } else if (type === 'leaf') {
      limb(ctx, d, [[ex, ey + hr * 0.2], [ex + side * hr * 0.55, ey - hr * 0.25], [ex + side * hr * 0.4, ey - hr * 0.7]], 1, hr * 0.4, '#5dbb54', { ease: t => Math.sin(t * Math.PI), capEnd: false });
    } else if (type === 'tuft') {
      shape(ctx, d, [[ex - hr * 0.18, ey + hr * 0.2], [ex + side * hr * 0.25, ey - hr * 0.45], [ex + side * hr * 0.05, ey - hr * 0.1], [ex + side * hr * 0.4, ey - hr * 0.25], [ex + hr * 0.2, ey + hr * 0.22]], tone(col, { l: -0.05 }));
    }
  }
}

// chifres e galhadas
function horns(ctx, d, hx, hy, hr, type) {
  const col = d.f.hornColor || '#f3e6c4';
  if (type === 'horns' || type === 'dragon') {
    for (const side of [1, -1]) {
      const bx = hx + side * hr * 0.35 - hr * 0.05; const by = hy - hr * 0.7;
      const back = type === 'dragon' ? hr * 0.75 : hr * 0.25;
      limb(ctx, d, [[bx, by + hr * 0.1], [bx + back * 0.4, by - hr * 0.45], [bx + back, by - hr * (type === 'dragon' ? 0.75 : 0.62)]], hr * 0.24, 1, side > 0 ? tone(col, { l: -0.08 }) : col, { capEnd: false });
    }
  } else if (type === 'curl') {
    for (const side of [1, -1]) {
      const cx = hx + side * hr * 0.55; const cy = hy - hr * 0.45;
      limb(ctx, d, [[cx - side * hr * 0.2, cy - hr * 0.2], [cx + side * hr * 0.6, cy - hr * 0.5], [cx + side * hr * 0.55, cy + hr * 0.45], [cx + side * hr * 0.15, cy + hr * 0.3]], hr * 0.32, hr * 0.12, side > 0 ? tone(col, { l: -0.08 }) : col);
    }
  } else if (type === 'antlers') {
    const col2 = d.f.hornColor || '#c9a27a';
    for (const side of [1, -1]) {
      const bx = hx + side * hr * 0.35; const by = hy - hr * 0.72;
      const size = 1 + d.st * 0.35;
      limb(ctx, d, [[bx, by], [bx + side * hr * 0.2, by - hr * 0.6 * size], [bx + side * hr * 0.55 * size, by - hr * 1.0 * size]], hr * 0.13, hr * 0.07, col2, { gloss: false });
      for (let k = 1; k <= 1 + d.st; k++) {
        const p = K.bez([[bx, by], [bx + side * hr * 0.2, by - hr * 0.6 * size], [bx + side * hr * 0.55 * size, by - hr * 1.0 * size]], 0.3 + k * 0.2);
        limb(ctx, d, [p, [p[0] - side * hr * 0.15, p[1] - hr * 0.35]], hr * 0.08, hr * 0.05, col2, { gloss: false });
      }
      if (d.f.blossom) oval(ctx, d, bx + side * hr * 0.5 * size, by - hr * 0.95 * size, hr * 0.12, hr * 0.12, '#ff9ccf', { line: d.lw * 0.5 });
    }
  } else if (type === 'unicorn') {
    const bx = hx - hr * 0.15; const by = hy - hr * 0.78;
    const [b, box] = taper([[bx, by + hr * 0.15], [bx - hr * 0.2, by - hr * 0.9]], hr * 0.26, 1, { capEnd: false });
    paint(ctx, d, b, d.f.hornColor || '#fff3c4', box);
    for (let k = 1; k < 4; k++) { const p = K.bez([[bx, by + hr * 0.15], [bx - hr * 0.2, by - hr * 0.9]], k * 0.22); stroke(ctx, d, [[p[0] - hr * 0.1, p[1] + 2], [p[0] + hr * 0.08, p[1] - 5]], { w: d.lw * 0.4 }); }
  }
}

function snout(ctx, d, hx, hy, hr, type) {
  if (type === 'none') return;
  const sx = hx - hr * 0.68; const sy = hy + hr * 0.3;
  if (type === 'long') {
    shape(ctx, d, [[hx - hr * 0.2, sy - hr * 0.28], [hx - hr * 1.45, sy - hr * 0.12], [hx - hr * 1.5, sy + hr * 0.16], [hx - hr * 0.2, sy + hr * 0.3]], d.skin, { smooth: true });
    stroke(ctx, d, [[hx - hr * 1.4, sy + hr * 0.06], [hx - hr * 0.8, sy + hr * 0.1], [hx - hr * 0.3, sy + hr * 0.05]], { w: d.lw * 0.55 });
    for (let k = 0; k < 4; k++) shape(ctx, d, [[hx - hr * (1.3 - k * 0.22), sy + hr * 0.08], [hx - hr * (1.25 - k * 0.22), sy + hr * 0.2], [hx - hr * (1.2 - k * 0.22), sy + hr * 0.08]], '#ffffff', { line: d.lw * 0.3, gloss: false, shade: 0 });
    oval(ctx, d, hx - hr * 1.38, sy - hr * 0.12, hr * 0.05, hr * 0.035, d.line, { line: 0, gloss: false, shade: 0 });
    return;
  }
  if (type === 'horse') {
    // focinho alongado de equino
    oval(ctx, d, hx - hr * 0.62, hy + hr * 0.42, hr * 0.5, hr * 0.36, tone(d.skin, { l: 0.06 }), { rot: -0.45, gloss: false, shade: 0.25 });
    oval(ctx, d, hx - hr * 0.92, hy + hr * 0.5, hr * 0.07, hr * 0.05, '#2a1f33', { line: 0, shade: 0 });
    return;
  }
  if (type === 'pig') {
    oval(ctx, d, sx - hr * 0.05, sy, hr * 0.3, hr * 0.24, tone(d.skin, { l: 0.05, h: -5 }));
    oval(ctx, d, sx - hr * 0.12, sy, hr * 0.05, hr * 0.08, d.line, { line: 0, gloss: false, shade: 0 });
    oval(ctx, d, sx + hr * 0.05, sy, hr * 0.05, hr * 0.08, d.line, { line: 0, gloss: false, shade: 0 });
    return;
  }
  if (type === 'beak') {
    shape(ctx, d, [[hx - hr * 0.55, sy - hr * 0.25], [hx - hr * 1.15, sy + hr * 0.02], [hx - hr * 0.55, sy + hr * 0.22]], d.f.beakColor || '#f5b13d', { smooth: false });
    return;
  }
  if (type === 'trunk') {
    limb(ctx, d, [[sx + hr * 0.05, sy - hr * 0.05], [sx - hr * 0.45, sy + hr * 0.4], [sx - hr * 0.35, sy + hr * 1.15], [sx - hr * 0.6, sy + hr * 1.3]], hr * 0.38, hr * 0.18, d.skin);
    for (let k = 1; k < 5; k++) { const p = K.bez([[sx + hr * 0.05, sy - hr * 0.05], [sx - hr * 0.45, sy + hr * 0.4], [sx - hr * 0.35, sy + hr * 1.15], [sx - hr * 0.6, sy + hr * 1.3]], k * 0.18); stroke(ctx, d, [[p[0] - hr * 0.12, p[1]], [p[0] + hr * 0.1, p[1] - 3]], { w: d.lw * 0.35 }); }
    return;
  }
  const big = type === 'muzzle';
  oval(ctx, d, sx, sy, hr * (big ? 0.46 : 0.32), hr * (big ? 0.34 : 0.26), d.belly, { gloss: false, shade: 0.25 });
  oval(ctx, d, sx - hr * (big ? 0.34 : 0.22), sy - hr * 0.12, hr * 0.11, hr * 0.08, '#2a1f33', { line: 0, shade: 0 });
}

// caudas
function tail(ctx, d, x, y, type, len = 1) {
  const col = d.skin; const tipCol = d.f.tailTip || d.belly;
  const L = 100 * len;
  switch (type) {
    case 'thin': limb(ctx, d, [[x, y], [x + L * 0.7, y - L * 0.1], [x + L * 0.75, y - L * 0.9]], 22, 9, col); return [x + L * 0.75, y - L * 0.9];
    case 'bushy': {
      // cauda felpuda: engrossa até o meio e termina numa ponta clara
      const pts = [[x - 10, y + 5], [x + L * 0.8, y + L * 0.15], [x + L * 1.1, y - L * 0.95]];
      const ease = t => Math.sin(Math.min(1, t) * Math.PI * 0.8) / Math.sin(Math.PI * 0.8 * 0.625);
      const [tb, tbox] = taper(pts, 18, 58, { ease, n: 30 });
      paint(ctx, d, tb, col, tbox);
      clipTo(ctx, tb, () => { const p = K.bez(pts, 0.95); ctx.beginPath(); ctx.ellipse(p[0], p[1], 46, 46, 0, 0, TAU); ctx.fillStyle = tipCol; ctx.fill(); });
      ctx.beginPath(); tb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
      const tip = K.bez(pts, 1);
      return [tip[0], tip[1] - 10];
    }
    case 'puff': oval(ctx, d, x + 6, y - 6, 26, 24, tipCol); return [x + 6, y - 30];
    case 'curl': stroke(ctx, d, [[x, y], [x + 50, y - 30], [x + 10, y - 55], [x + 35, y - 70]], { w: 10, color: d.line }); stroke(ctx, d, [[x, y], [x + 50, y - 30], [x + 10, y - 55], [x + 35, y - 70]], { w: 5, color: col }); return [x + 35, y - 70];
    case 'spike': {
      const pts = [[x - 20, y - 10], [x + L * 0.9, y + 40], [x + L * 1.6, y - 40]];
      limb(ctx, d, pts, 58, 2, col, { capEnd: false, ease: t => Math.pow(t, 0.8) });
      clipTo(ctx, taper(pts, 58, 2, { capEnd: false })[0], () => { const [b] = taper(pts, 22, 1, { shift: 1.6, capEnd: false }); ctx.beginPath(); b(ctx); ctx.fillStyle = d.belly; ctx.fill(); });
      if (d.f.tailSpikes) for (let k = 0; k < 4; k++) { const p = K.bez(pts, 0.2 + k * 0.17); const n = 28 - k * 5; shape(ctx, d, [[p[0] - n * 0.4, p[1] - n * 0.6], [p[0] + n * 0.2, p[1] - n * 1.4], [p[0] + n * 0.4, p[1] - n * 0.5]], d.second, { gloss: false }); }
      return K.bez(pts, 1);
    }
    case 'fluke': oval(ctx, d, x + 40, y + 20, 55, 18, tone(col, { l: -0.12 }), { rot: -0.3 }); for (let k = 0; k < 3; k++) stroke(ctx, d, [[x + 10 + k * 25, y + 12], [x + 25 + k * 25, y + 32]], { w: d.lw * 0.35 }); return [x + 80, y];
    case 'zigzag': shape(ctx, d, [[x, y + 8], [x + 40, y - 20], [x + 25, y - 30], [x + 70, y - 70], [x + 60, y - 80], [x + 110, y - 120], [x + 75, y - 60], [x + 90, y - 55], [x + 45, y - 15], [x + 55, y - 8], [x + 10, y - 10]], d.f.tailColor || col); return [x + 110, y - 120];
    case 'stub': oval(ctx, d, x + 8, y - 4, 16, 12, col); return [x + 10, y - 16];
    case 'long': limb(ctx, d, [[x, y], [x + L * 0.6, y + L * 0.35], [x + L * 1.1, y - L * 0.5], [x + L * 0.9, y - L * 0.95]], 24, 10, col); return [x + L * 0.9, y - L * 0.95];
    case 'flametail': { const pts = [[x, y], [x + L * 0.6, y + 10], [x + L * 0.85, y - L * 0.6]]; limb(ctx, d, pts, 22, 12, col); return K.bez(pts, 1); }
    default: return null;
  }
}

// ── Quadrúpede ──
function quad(ctx, d, H) {
  const f = d.f;
  let bx = 290; let by = 342; let rx = 102; let ry = 62; let lw = 34; let hr = 70;
  if (f.heavy) { rx = 122; ry = 80; by = 330; lw = 46; hr = 66; }
  if (f.tall) { rx = 96; ry = 54; by = 300; lw = 26; hr = 58; }
  if (f.small) { rx = 82; ry = 58; by = 372; lw = 30; hr = 82; }
  if (f.frog) { rx = 100; ry = 74; by = 368; hr = 0; }
  if (f.lizard) { ry = 52; by = 368; lw = 30; hr = 64; }
  hr *= f.headScale || 1;
  const neck = f.neck;
  let hx = bx - rx * 0.8; let hy = by - ry * 0.7 - hr * 0.35;
  if (neck) { hx = bx - rx * 0.95; hy = by - ry - 150; hr *= 0.75; }
  if (f.lizard) { hx = bx - rx * 1.05; hy = by - ry * 0.55 - hr * 0.2; }
  const a = { head: [hx, hy, hr], top: [hx - hr * 0.1, hy - hr * 0.95], back: [bx + rx * 0.1, by - ry * 0.95], tail: [bx + rx * 0.85, by - ry * 0.25], forehead: [hx - hr * 0.25, hy - hr * 0.52], side: [bx + 10, by - ry * 0.5], ground: GROUND, w: rx * 2 };
  if (f.frog) Object.assign(a, { head: [bx - rx * 0.45, by - ry * 0.75, 64], top: [bx - rx * 0.45, by - ry * 1.5] });

  H.back(a);
  // cauda
  const tailTip = tail(ctx, d, a.tail[0], a.tail[1], f.tail || 'thin', f.tailLen || 1);
  if (tailTip) a.tailTip = tailTip;
  // pernas distantes
  const far = tone(d.skin, { l: -0.08 });
  const legTop = by + ry * 0.2;
  if (f.frog) {
    oval(ctx, d, bx + rx * 0.62, by + ry * 0.35, rx * 0.45, ry * 0.55, far);
  } else {
    leg(ctx, d, bx + rx * 0.62, legTop, lw, far, { lean: 6 });
    leg(ctx, d, bx - rx * 0.42, legTop, lw, far, { lean: -2 });
  }
  // corpo
  const [bb, bbox] = f.frog ? E(bx, by, rx, ry) : E(bx, by, rx, ry, -0.04);
  paint(ctx, d, bb, d.skin, bbox);
  pattern(ctx, d, bb, bbox);
  if (!f.noBelly) clipTo(ctx, bb, () => { ctx.beginPath(); ctx.ellipse(bx - rx * 0.15, by + ry * 0.75, rx * 0.8, ry * 0.55, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill(); });
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  // enfeites do corpo
  if (f.spines) for (let k = 0; k < 9; k++) { const t = k / 8; const px = bx - rx * 0.6 + rx * 1.25 * t; const py = by - ry * Math.sin(Math.PI * (0.15 + t * 0.7)) * 0.98; const n = 34 + Math.sin(t * Math.PI) * 18; shape(ctx, d, [[px - 14, py + 6], [px + n * 0.55, py - n], [px + 16, py + 8]], d.f.spineColor || tone(d.skin, { l: -0.15 }), { gloss: false }); }
  if (f.shell) {
    const [sb, sbox] = E(bx + 8, by - ry * 0.35, rx * 0.95, ry * 0.95);
    paint(ctx, d, sb, d.f.shellColor || d.second, sbox);
    clipTo(ctx, sb, () => { for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(bx + k * rx * 0.4, by - ry * 1.3); ctx.lineTo(bx + k * rx * 0.45 + 5, by + ry * 0.3); ctx.lineWidth = d.lw * 0.6; ctx.strokeStyle = d.line; ctx.stroke(); } ctx.beginPath(); ctx.moveTo(bx - rx, by - ry * 0.5); ctx.lineTo(bx + rx, by - ry * 0.5); ctx.stroke(); });
    if (f.palm) { limb(ctx, d, [[bx + 20, by - ry * 1.2], [bx + 30, by - ry * 2.2], [bx + 5, by - ry * 3]], 16, 12, '#9b6b3a', { gloss: false }); for (let k = 0; k < 5; k++) { const ang = -Math.PI + k * 0.6 - 0.2; limb(ctx, d, [[bx + 5, by - ry * 3], [bx + 5 + Math.cos(ang) * 55, by - ry * 3 + Math.sin(ang) * 30 - 10], [bx + 5 + Math.cos(ang) * 95, by - ry * 3 + Math.sin(ang) * 20 + 25]], 1, 30, '#52b752', { capEnd: false, capStart: false, ease: t => Math.sin(t * Math.PI) }); } }
  }
  if (f.humps) for (const k of [0, 1]) oval(ctx, d, bx - 25 + k * 55, by - ry * 0.95, 34, 30, d.skin);
  if (f.canopy) {
    const cy = by - ry * 1.25;
    for (const [ox, oy, r] of [[-50, 10, 45], [0, -20, 55], [55, 5, 48], [20, 25, 40]]) oval(ctx, d, bx + ox, cy + oy, r, r * 0.85, d.f.canopyColor || '#4fae4c');
    if (d.st === 2) for (const [ox, oy] of [[-40, -10], [30, -35], [60, 20]]) oval(ctx, d, bx + ox, cy + oy, 9, 9, '#ff9ccf', { line: d.lw * 0.4 });
  }
  if (f.leafback) for (let k = 0; k < 3; k++) limb(ctx, d, [[bx - 20 + k * 35, by - ry * 0.85], [bx - 50 + k * 35, by - ry * 1.6], [bx - 10 + k * 40, by - ry * 2.0]], 1, 34, '#5fbf55', { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
  // pernas próximas
  if (f.frog) {
    oval(ctx, d, bx + rx * 0.5, by + ry * 0.45, rx * 0.42, ry * 0.5, d.skin);
    oval(ctx, d, bx + rx * 0.2, GROUND - 12, 34, 14, d.skin, { gloss: false });
    leg(ctx, d, bx - rx * 0.55, by + ry * 0.2, 26, d.skin, { lean: -8 });
  } else {
    leg(ctx, d, bx + rx * 0.45, legTop + 6, lw, d.skin, { lean: 2 });
    leg(ctx, d, bx - rx * 0.62, legTop + 6, lw, d.skin, { lean: -6 });
  }
  // pescoço
  if (neck) {
    const pts = [[bx - rx * 0.55, by - ry * 0.4], [bx - rx * 0.75, by - ry - 60], [hx + 10, hy + hr * 0.4]];
    limb(ctx, d, pts, 52, 34, d.skin);
    if (d.f.pattern === 'spots') clipTo(ctx, taper(pts, 52, 34)[0], () => { ctx.fillStyle = d.mark; for (let k = 0; k < 4; k++) { const p = K.bez(pts, 0.15 + k * 0.22); ctx.beginPath(); ctx.ellipse(p[0] + 5, p[1], 10, 8, 0, 0, TAU); ctx.fill(); } });
  }
  if (f.mane && !f.frog) {
    const pts = []; const n = 9;
    for (let k = 0; k <= n; k++) { const ang = -Math.PI * 0.05 + (k / n) * Math.PI * 1.25; const r = hr * (k % 2 ? 1.18 : 1.42); pts.push([hx + hr * 0.25 + Math.cos(ang) * r, hy + Math.sin(ang - Math.PI * 0.75) * r]); }
    shape(ctx, d, pts, d.f.maneColor || d.second, { smooth: true });
  }
  // cabeça
  const [hxx, hyy, hrr] = a.head;
  if (f.hair) {
    // crina em mechas descendo pela nuca
    const hc = d.f.maneColor || d.second;
    for (let k = 0; k < 5; k++) {
      const sx = hxx + hrr * (0.05 + k * 0.32); const sy = hyy - hrr * (0.85 - k * 0.32);
      limb(ctx, d, [[sx - 6, sy + 8], [sx + 34, sy - 14], [sx + 52, sy + 26]], 34 - k * 2, 4, k % 2 ? hc : tone(hc, { l: -0.07 }), { capEnd: false, gloss: false });
    }
  }
  if (!f.frog) {
    H.head(a);
    ears(ctx, d, hxx, hyy, hrr, f.ears);
    if (f.horns && f.horns !== 'unicorn' && f.horns !== 'rhino') horns(ctx, d, hxx, hyy, hrr, f.horns);
    const [hb, hbox] = E(hxx, hyy, hrr * (f.lizard ? 1.15 : 1.05), hrr * (f.lizard ? 0.82 : 0.95));
    paint(ctx, d, hb, d.skin, hbox);
    if (f.mask) clipTo(ctx, hb, () => { ctx.beginPath(); ctx.ellipse(hxx - hrr * 0.2, hyy - hrr * 0.05, hrr * 0.95, hrr * 0.3, 0, 0, TAU); ctx.fillStyle = d.mark; ctx.fill(); ctx.beginPath(); hb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke(); });
    if (f.cheeks) for (const s of [-1, 1]) oval(ctx, d, hxx + s * hrr * 0.55 - hrr * 0.15, hyy + hrr * 0.35, hrr * 0.17, hrr * 0.14, f.cheeks, { line: d.lw * 0.5, gloss: false });
    snout(ctx, d, hxx, hyy, hrr, f.snout || 'muzzle');
    face(ctx, d, hxx, hyy, hrr, { mouthY: f.snout === 'long' ? 0.5 : 0.55, eyeY: -0.12, noBlush: f.lizard });
    if (f.horns === 'unicorn') horns(ctx, d, hxx, hyy, hrr, 'unicorn');
    if (f.horns === 'rhino') { const sx = hxx - hrr * 0.75; limb(ctx, d, [[sx + 10, hyy + hrr * 0.1], [sx - 10, hyy - hrr * 0.5]], 34, 1, f.hornColor || '#e9dcc0', { capEnd: false }); }
    if (f.tusks) for (const s of [0, 1]) limb(ctx, d, [[hxx - hrr * (0.35 - s * 0.3), hyy + hrr * 0.55], [hxx - hrr * (0.9 - s * 0.3), hyy + hrr * 1.05], [hxx - hrr * (1.25 - s * 0.3), hyy + hrr * 0.6]], 18, 4, '#fbf3df', { capEnd: false });
  } else {
    // sapo: cabeça fundida ao corpo, olhos saltados no topo
    const [fx, fy] = [bx - rx * 0.45, by - ry * 0.55];
    for (const s of [1, -1]) oval(ctx, d, fx + s * 36, fy - 48, 32, 30, s > 0 ? tone(d.skin, { l: -0.05 }) : d.skin);
    K.eye(ctx, d, fx + 36, fy - 50, 24, { fierce: d.st === 2 ? 0.7 : d.st * 0.3, inner: -1 });
    K.eye(ctx, d, fx - 36, fy - 48, 22, { fierce: d.st === 2 ? 0.7 : d.st * 0.3, inner: 1 });
    stroke(ctx, d, [[fx - 70, fy + 4], [fx, fy + 30], [fx + 60, fy + 2]], { w: d.lw * 0.8 });
    if (d.st === 0) { K.blush(ctx, fx - 55, fy + 10, 14); K.blush(ctx, fx + 50, fy + 8, 14); }
    if (f.cheeks) oval(ctx, d, fx + 70, fy + 8, 24, 20, f.cheeks);
    a.head = [fx, fy - 30, 70];
  }
  H.front(a);
  return a;
}

// ── Bípede ──
function biped(ctx, d, H) {
  const f = d.f;
  let bx = 256; let by = 338; let rx = 72; let ry = 86; let hr = 70;
  if (f.muscle) { rx = 86; ry = 84; hr = 58; by = 330; }
  if (f.tiny) { rx = 62; ry = 66; hr = 74; by = 368; }
  hr *= f.headScale || 1;
  const hx = bx - 6; const hy = by - ry - hr * 0.5;
  const a = { head: [hx, hy, hr], top: [hx, hy - hr * 0.95], back: [bx + rx * 0.55, by - ry * 0.6], tail: [bx + rx * 0.7, by + ry * 0.3], forehead: [hx - hr * 0.1, hy - hr * 0.55], side: [bx + rx * 0.3, by - ry * 0.4], ground: GROUND, w: rx * 2.6 };
  H.back(a);
  if (f.wings) wings(ctx, d, a, f.wings);
  if (f.tail) { const tip = tail(ctx, d, a.tail[0], a.tail[1], f.tail, f.tailLen || 0.9); if (tip) a.tailTip = tip; }
  const far = tone(d.skin, { l: -0.08 });
  const armW = f.muscle ? 44 : 28;
  // braço distante
  limb(ctx, d, [[bx + rx * 0.7, by - ry * 0.35], [bx + rx * 1.15, by - ry * 0.05], [bx + rx * 1.2, by + ry * 0.25]], armW, armW * 0.85, far, { gloss: false });
  hand(ctx, d, bx + rx * 1.2, by + ry * 0.3, armW, far);
  // pernas
  if (!f.robe) {
    for (const [lx, col] of [[bx + rx * 0.4, far], [bx - rx * 0.4, d.skin]]) {
      limb(ctx, d, [[lx, by + ry * 0.4], [lx - 4, GROUND - 16]], f.muscle ? 44 : 34, f.muscle ? 40 : 30, col, { gloss: false });
      oval(ctx, d, lx - 14, GROUND - 12, f.muscle ? 32 : 26, 14, f.f2 || tone(col, { l: -0.04 }), { gloss: false, shade: 0.3 });
    }
  }
  // corpo
  let bb; let bbox;
  if (f.robe) [bb, bbox] = K.poly([[bx - rx * 0.75, by - ry * 0.75], [bx + rx * 0.75, by - ry * 0.75], [bx + rx * 1.25, GROUND - 6], [bx - rx * 1.3, GROUND - 6]], true);
  else if (f.muscle) [bb, bbox] = K.poly([[bx - rx * 1.1, by - ry * 0.85], [bx + rx * 1.05, by - ry * 0.9], [bx + rx * 0.7, by + ry * 0.75], [bx - rx * 0.75, by + ry * 0.75]], true);
  else [bb, bbox] = E(bx, by, rx, ry);
  paint(ctx, d, bb, f.robe ? (f.robeColor || d.second) : d.skin, bbox);
  pattern(ctx, d, bb, bbox);
  if (!f.robe && !f.noBelly) clipTo(ctx, bb, () => { ctx.beginPath(); ctx.ellipse(bx - rx * 0.12, by + ry * 0.2, rx * 0.6, ry * 0.7, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill(); });
  if (f.wraps) clipTo(ctx, bb, () => { ctx.strokeStyle = tone(d.belly, { l: -0.1 }); ctx.lineWidth = 4; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(bx - rx * 1.2, by - ry + k * 30); ctx.lineTo(bx + rx * 1.2, by - ry + k * 30 + 18); ctx.stroke(); } });
  if (f.robe) clipTo(ctx, bb, () => { ctx.fillStyle = tone(f.robeColor || d.second, { l: 0.12 }); ctx.fillRect(bx - rx * 1.4, GROUND - 40, rx * 2.8, 12); });
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  if (f.belt) { shape(ctx, d, [[bx - rx * 0.95, by + ry * 0.2], [bx + rx * 0.95, by + ry * 0.18], [bx + rx * 0.92, by + ry * 0.38], [bx - rx * 0.92, by + ry * 0.4]], f.belt, { gloss: false }); }
  if (f.scarf) shape(ctx, d, [[bx - rx * 0.7, by - ry * 0.8], [bx + rx * 0.7, by - ry * 0.82], [bx + rx * 0.6, by - ry * 0.55], [bx + rx * 1.4, by - ry * 0.2], [bx + rx * 1.2, by - ry * 0.05], [bx - rx * 0.65, by - ry * 0.55]], f.scarf, { smooth: true });
  // braço próximo
  limb(ctx, d, [[bx - rx * 0.7, by - ry * 0.4], [bx - rx * 1.2, by - ry * 0.15], [bx - rx * 1.3, by + ry * 0.15]], armW, armW * 0.85, d.skin);
  hand(ctx, d, bx - rx * 1.32, by + ry * 0.2, armW, d.skin);
  // cabeça
  H.head(a);
  ears(ctx, d, hx, hy, hr, f.ears);
  if (f.horns) horns(ctx, d, hx, hy, hr, f.horns);
  const [hb, hbox] = E(hx, hy, hr * 1.04, hr * 0.96);
  paint(ctx, d, hb, f.headColor || d.skin, hbox);
  if (f.mask) clipTo(ctx, hb, () => { ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.02, hr * 1.2, hr * 0.32, 0, 0, TAU); ctx.fillStyle = d.mark; ctx.fill(); ctx.beginPath(); hb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke(); });
  if (f.eyepatch) for (const s of [-1, 1]) oval(ctx, d, hx + s * hr * 0.38 - hr * 0.1, hy - hr * 0.02, hr * 0.26, hr * 0.32, d.mark, { line: 0, gloss: false, shade: 0, rot: s * 0.5 });
  if (f.wraps) clipTo(ctx, hb, () => { ctx.strokeStyle = tone(d.belly, { l: -0.12 }); ctx.lineWidth = 4; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(hx - hr * 1.2, hy - hr + k * 24); ctx.lineTo(hx + hr * 1.2, hy - hr + k * 24 - 14); ctx.stroke(); } });
  if (f.snout) snout(ctx, d, hx + hr * 0.25, hy, hr * 0.85, f.snout);
  face(ctx, d, hx, hy, hr, { facing: f.snout ? 'left' : 'front', eyeY: -0.05, mouthY: 0.45 });
  if (f.hood) shape(ctx, d, [[hx - hr * 1.1, hy + hr * 0.2], [hx - hr * 0.95, hy - hr * 0.9], [hx, hy - hr * 1.25], [hx + hr * 0.95, hy - hr * 0.9], [hx + hr * 1.1, hy + hr * 0.2], [hx + hr * 0.8, hy - hr * 0.5], [hx - hr * 0.8, hy - hr * 0.5]], f.hood, { smooth: true });
  H.front(a);
  return a;
}

function hand(ctx, d, x, y, w, col) {
  if (d.f.gloves) { oval(ctx, d, x, y + 6, w * 0.95, w * 0.85, d.f.gloves); stroke(ctx, d, [[x - w * 0.5, y], [x - w * 0.1, y + w * 0.3]], { w: d.lw * 0.45 }); return; }
  if (d.f.muscle) { oval(ctx, d, x, y + 4, w * 0.62, w * 0.55, d.f.fist || tone(col, { l: 0.04 })); return; }
  oval(ctx, d, x, y + 4, w * 0.55, w * 0.5, tone(col, { l: 0.03 }), { gloss: false });
}

// ── Asas (penas, morcego, inseto ou fada) ──
function wings(ctx, d, a, type) {
  const [sx, sy] = a.side;
  const big = d.st === 2 ? 1.25 : d.st === 1 ? 1.05 : 0.8;
  const col = d.f.wingColor || d.second;
  for (const side of [1, 0]) {
    const lift = side ? 0 : 22;
    const tipX = sx + (side ? 150 : 120) * big; const tipY = sy - (side ? 150 : 175) * big + lift;
    const root = [sx - 10 + (side ? 0 : -30), sy + 10];
    const c = side ? tone(col, { l: -0.08 }) : col;
    if (type === 'bat' || type === 'dragon') {
      // membrana com bordas côncavas entre os "dedos" e ossos aparentes
      const J = [sx + 40 * big, sy - 125 * big + lift];
      const base = [sx + 34, sy + 38];
      const F = [[tipX, tipY], [tipX + 8 * big, tipY + 85 * big], [tipX - 38 * big, tipY + 140 * big], base];
      const build = cx => {
        cx.moveTo(...root);
        cx.quadraticCurveTo(root[0] + 4, J[1] + 30 * big, J[0], J[1]);
        cx.quadraticCurveTo(J[0] + (tipX - J[0]) * 0.5, tipY - 18 * big, tipX, tipY);
        for (let k = 1; k < F.length; k++) {
          const p = F[k - 1]; const q = F[k];
          const mx = (p[0] + q[0]) / 2; const my = (p[1] + q[1]) / 2;
          cx.quadraticCurveTo(mx + (J[0] - mx) * 0.32, my + (J[1] - my) * 0.32, q[0], q[1]);
        }
        cx.closePath();
      };
      const xs = [root[0], J[0], tipX, base[0], F[2][0]]; const ys = [root[1], J[1], tipY, base[1], F[2][1]];
      paint(ctx, d, build, c, [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)], { gloss: false, shade: 0.35 });
      for (const q of F.slice(1, 3)) limb(ctx, d, [J, q], 9, 4, tone(c, { l: -0.12 }), { gloss: false, line: d.lw * 0.5 });
      limb(ctx, d, [root, J, [tipX, tipY]], 14, 6, tone(c, { l: -0.08 }), { gloss: false, line: d.lw * 0.6 });
      if (type === 'dragon') shape(ctx, d, [[J[0] - 6, J[1] + 2], [J[0] - 2, J[1] - 26], [J[0] + 10, J[1] - 2]], '#f3e6c4', { smooth: false, line: d.lw * 0.5 });
    } else if (type === 'fairy') {
      oval(ctx, d, sx + 50, sy - 90 + lift, 45 * big, 80 * big, 'rgba(210,240,255,0.75)', { rot: 0.6, alpha: 0.85, line: d.lw * 0.5 });
      oval(ctx, d, sx + 55, sy - 10 + lift, 30 * big, 45 * big, 'rgba(255,220,250,0.75)', { rot: 1.1, alpha: 0.85, line: d.lw * 0.5 });
    } else {
      // asa de penas: bordo de ataque curvo e penas arredondadas na borda de fuga
      const base = [sx + 26, sy + 34];
      const ctrl = [root[0] + (tipX - root[0]) * 0.15, tipY - 6 * big];
      const N = 5;
      const tr = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const bulge = Math.sin(t * Math.PI) * 46 * big;
        tr.push([tipX + (base[0] - tipX) * t + bulge * 0.7, tipY + (base[1] - tipY) * t + bulge * 0.45]);
      }
      const feather = (cx, list, puff) => {
        for (let k = 1; k < list.length; k++) {
          const p = list[k - 1]; const q = list[k];
          const mx = (p[0] + q[0]) / 2; const my = (p[1] + q[1]) / 2;
          const dx = q[0] - p[0]; const dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1;
          cx.quadraticCurveTo(mx + (dy / l) * puff, my - (dx / l) * puff, q[0], q[1]);
        }
      };
      const build = cx => { cx.moveTo(...root); cx.quadraticCurveTo(...ctrl, tipX, tipY); feather(cx, tr, 22 * big); cx.closePath(); };
      const xs = [root[0], tipX, base[0], ...tr.map(p => p[0])]; const ys = [root[1], tipY, base[1], ...tr.map(p => p[1])];
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
      paint(ctx, d, build, c, box, { gloss: false, shade: 0.3 });
      // coberteiras (camada interna mais clara)
      const inner = tr.map(([px, py]) => [root[0] + (px - root[0]) * 0.55, root[1] + (py - root[1]) * 0.55]);
      const b2 = cx => { cx.moveTo(...root); cx.quadraticCurveTo(root[0] + (inner[0][0] - root[0]) * 0.3, inner[0][1] - 8, ...inner[0]); feather(cx, inner, 12 * big); cx.closePath(); };
      paint(ctx, d, b2, tone(c, { l: 0.08 }), box, { gloss: true, shade: 0, line: d.lw * 0.5 });
      for (const p of tr.slice(1, N)) stroke(ctx, d, [[root[0] + (p[0] - root[0]) * 0.6, root[1] + (p[1] - root[1]) * 0.6], [p[0] - (p[0] - root[0]) * 0.08, p[1] - (p[1] - root[1]) * 0.08]], { w: d.lw * 0.35, alpha: 0.5 });
    }
  }
}

// ── Ave ──
function bird(ctx, d, H) {
  const f = d.f;
  const fly = f.fly || (f.raptor && d.st === 2);
  const lift = fly ? 40 : 0;
  let bx = 272; let by = 330 - lift; let rx = 86; let ry = 76; let hr = 58;
  if (f.chick) { rx = 82; ry = 80; by = 360; hr = 0; }
  if (f.longneck) { rx = 92; ry = 62; by = 320; hr = 42; }
  if (f.round) { rx = 92; ry = 92; by = 345; hr = 0; }
  let hx = bx - rx * 0.62; let hy = by - ry * 0.95; if (f.longneck) { hx = bx - rx * 0.95; hy = by - 175; }
  if (f.chick || f.round) { hx = bx - rx * 0.15; hy = by - ry * 0.25; hr = rx * 0.8; }
  const a = { head: [hx, hy, hr], top: [hx, hy - hr * 0.95], back: [bx + rx * 0.3, by - ry * 0.9], tail: [bx + rx * 0.9, by + ry * 0.1], forehead: [hx - hr * 0.1, hy - hr * 0.55], side: [bx + 10, by - ry * 0.4], ground: GROUND, w: rx * 2.6, float: fly };
  H.back(a);
  if (f.fan) { for (let k = 0; k < 9; k++) { const ang = -Math.PI * 0.95 + k * 0.17; const ex = bx + 40 + Math.cos(ang + Math.PI * 0.5) * 190; const ey = by + Math.sin(ang + Math.PI * 0.5) * 170 - 30; limb(ctx, d, [[bx + 40, by], [ex, ey]], 10, 46, k % 2 ? d.second : tone(d.second, { h: 25 }), { gloss: false }); oval(ctx, d, ex, ey, 14, 16, '#3a8fd8', { line: d.lw * 0.4 }); oval(ctx, d, ex, ey, 6, 7, '#f0c040', { line: 0 }); } }
  // cauda de penas
  if (!f.fan) for (let k = 0; k < 3; k++) limb(ctx, d, [[bx + rx * 0.7, by + ry * 0.15], [bx + rx * (1.25 + k * 0.08), by + ry * (0.05 + k * 0.3) - 20]], 26, 14, k === 1 ? d.second : tone(d.skin, { l: -0.06 }), { gloss: false });
  if (f.wings !== false) wings(ctx, d, { side: [bx + 20, by - ry * 0.3] }, f.bat ? 'bat' : 'feather');
  // pernas
  if (!fly && !f.noLegs) for (const [lx, c] of [[bx + 20, '#e3a23b'], [bx - 22, '#f0b04a']]) {
    limb(ctx, d, [[lx, by + ry * 0.7], [lx - 4, GROUND - 6]], 10, 9, f.legColor || c, { gloss: false });
    for (const ang of [-0.5, 0, 0.45]) limb(ctx, d, [[lx - 4, GROUND - 6], [lx - 4 + Math.cos(Math.PI + ang) * 22, GROUND - 2 + Math.sin(ang) * 4]], 7, 5, f.legColor || c, { gloss: false });
  }
  // corpo
  const [bb, bbox] = E(bx, by, rx, ry, -0.1);
  paint(ctx, d, bb, d.skin, bbox);
  pattern(ctx, d, bb, bbox);
  clipTo(ctx, bb, () => { ctx.beginPath(); ctx.ellipse(bx - rx * 0.35, by + ry * 0.35, rx * 0.62, ry * 0.7, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill(); });
  if (f.flippers) shape(ctx, d, [[bx - 10, by - ry * 0.4], [bx + 30, by - ry * 0.2], [bx + 60, by + ry * 0.55], [bx + 25, by + ry * 0.4]], tone(d.skin, { l: -0.05 }), { smooth: true });
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  if (f.wings !== false && !f.bat) { // asa dobrada sobre o corpo
    const pts = [[bx - rx * 0.25, by - ry * 0.45], [bx + rx * 0.55, by - ry * 0.4], [bx + rx * 1.05, by + ry * 0.35], [bx + rx * 0.7, by + ry * 0.25], [bx + rx * 0.75, by + ry * 0.5], [bx + rx * 0.35, by + ry * 0.35], [bx - rx * 0.1, by + ry * 0.15]];
    shape(ctx, d, pts, d.second, { smooth: true });
  }
  // pescoço longo
  if (f.longneck) limb(ctx, d, [[bx - rx * 0.6, by - ry * 0.3], [bx - rx * 1.25, by - 80], [hx + 8, hy + hr * 0.6]], 34, 26, d.skin);
  // cabeça
  H.head(a);
  if (f.tufts) ears(ctx, d, hx, hy, hr, 'tuft');
  if (f.crest) for (let k = 0; k < 3; k++) limb(ctx, d, [[hx + k * 10, hy - hr * 0.8], [hx + 30 + k * 14, hy - hr * (1.5 + k * 0.15)]], 14, 4, k === 1 ? d.second : d.f.crestColor || d.accent, { gloss: false });
  if (f.comb) for (let k = 0; k < 3; k++) oval(ctx, d, hx - 12 + k * 16, hy - hr * 0.92 - (k === 1 ? 6 : 0), 12, 16, '#e43b3b', { gloss: false });
  if (!(f.chick || f.round)) paint(ctx, d, E(hx, hy, hr, hr * 0.95)[0], d.f.headColor || d.skin, E(hx, hy, hr, hr * 0.95)[1]);
  if (f.facedisk) oval(ctx, d, hx - hr * 0.15, hy, hr * 0.85, hr * 0.7, d.belly, { gloss: false, line: d.lw * 0.5 });
  // bico
  const bkx = (f.chick || f.round) ? hx - hr * 0.55 : hx - hr * 0.75; const bky = (f.chick || f.round) ? hy + hr * 0.05 : hy + hr * 0.12;
  const bc = f.beakColor || '#f4b032';
  if (f.raptor) shape(ctx, d, [[bkx + 18, bky - 18], [bkx - 26, bky - 10], [bkx - 30, bky + 14], [bkx - 18, bky + 8], [bkx + 16, bky + 14]], bc, { smooth: true });
  else if (f.duck) shape(ctx, d, [[bkx + 14, bky - 14], [bkx - 34, bky - 6], [bkx - 36, bky + 8], [bkx + 14, bky + 12]], bc, { smooth: true });
  else if (f.parrot) shape(ctx, d, [[bkx + 16, bky - 22], [bkx - 22, bky - 16], [bkx - 26, bky + 18], [bkx - 8, bky + 6], [bkx + 16, bky + 14]], bc, { smooth: true });
  else shape(ctx, d, [[bkx + 12, bky - 13], [bkx - 26, bky], [bkx + 12, bky + 12]], bc, { smooth: false });
  if (f.wattle) oval(ctx, d, bkx + 10, bky + 26, 9, 14, '#e43b3b', { gloss: false });
  const er = (f.chick || f.round) ? hr * 0.42 : hr;
  face(ctx, d, hx + ((f.chick || f.round) ? hr * 0.05 : 0), hy - ((f.chick || f.round) ? hr * 0.15 : 0), er * ((f.chick || f.round) ? 1.6 : 1), { mouthY: 99, eyeY: -0.18, noBlush: !(f.chick || f.round), eyeSize: er * (f.facedisk ? 0.3 : 0.24) * ((f.chick || f.round) ? 1.4 : 1) });
  if (f.bat) ears(ctx, d, hx, hy - 10, hr * 1.1, 'pointy', { front: true });
  H.front(a);
  return a;
}

// ── Peixe / cetáceo ──
function fish(ctx, d, H) {
  const f = d.f;
  const cy = 290;
  const a = { head: [170, cy - 10, 60], top: [250, cy - 100], back: [270, cy - 92], tail: [420, cy], forehead: [175, cy - 50], side: [270, cy - 40], ground: GROUND, w: 330, float: true };
  H.back(a);
  if (f.puffer) {
    const r = 110 + d.st * 6;
    for (let k = 0; k < 20; k++) { const ang = (k / 20) * TAU; const x1 = 256 + Math.cos(ang) * r * 0.92; const y1 = cy + Math.sin(ang) * r * 0.85; shape(ctx, d, [[x1 + Math.cos(ang + 1.6) * 10, y1 + Math.sin(ang + 1.6) * 10], [256 + Math.cos(ang) * (r + 34), cy + Math.sin(ang) * (r * 0.85 + 34)], [x1 - Math.cos(ang + 1.6) * 10, y1 - Math.sin(ang + 1.6) * 10]], d.f.spineColor || '#f6e7b8', { gloss: false, shade: 0 }); }
    shape(ctx, d, [[350, cy], [400, cy - 40], [395, cy + 40]], d.second, { smooth: true });
    const [bb, bbox] = E(256, cy, r, r * 0.88);
    paint(ctx, d, bb, d.skin, bbox);
    pattern(ctx, d, bb, bbox);
    clipTo(ctx, bb, () => { ctx.beginPath(); ctx.ellipse(240, cy + r * 0.6, r * 0.9, r * 0.5, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill(); });
    ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
    face(ctx, d, 230, cy - 10, r * 0.85, { facing: 'front', mouthY: 0.38 });
    a.head = [230, cy - 10, r]; a.top = [240, cy - r]; a.back = [270, cy - r];
    H.front(a); return a;
  }
  const len = f.whale ? 1.12 : 1;
  const nose = f.shark ? [100, cy + 5] : f.whale ? [98, cy - 5] : [112, cy];
  const top = cy - (f.whale ? 95 : f.dolphin ? 70 : 80) * (f.slim ? 0.75 : 1);
  const bot = cy + (f.whale ? 85 : 70) * (f.slim ? 0.75 : 1);
  const tx = 400 * len - (len - 1) * 120;
  const pts = [nose, [nose[0] + 15, top + 25], [220, top], [330, top + 18], [tx, cy - 14], [tx, cy + 14], [330, bot - 12], [220, bot], [nose[0] + 20, bot - 20]];
  // nadadeira caudal
  const tailCol = d.second;
  if (f.dolphin || f.whale) shape(ctx, d, [[tx - 10, cy], [tx + 60, cy - 55], [tx + 85, cy - 45], [tx + 40, cy], [tx + 85, cy + 45], [tx + 60, cy + 55]], tailCol, { smooth: true });
  else shape(ctx, d, [[tx - 12, cy], [tx + 70, cy - 75], [tx + 55, cy], [tx + 70, cy + 75]], tailCol, { smooth: true });
  // nadadeira dorsal
  if (f.shark) shape(ctx, d, [[250, top + 8], [300, top - 85], [320, top + 18]], tailCol, { smooth: false });
  else shape(ctx, d, [[205, top + 6], [270, top - 48], [330, top - 30], [330, top + 20]], tailCol, { smooth: true });
  if (f.whiskers) for (const s of [-1, 1]) limb(ctx, d, [[nose[0] + 18, cy + 10 + s * 6], [nose[0] - 14, cy + 22 + s * 14], [nose[0] - 26, cy + 40 + s * 22]], 5, 2, d.accent, { gloss: false, capEnd: false });
  const [bb, bbox] = K.poly(pts, true);
  paint(ctx, d, bb, d.skin, bbox);
  clipTo(ctx, bb, () => {
    ctx.beginPath(); ctx.ellipse(250, bot + 10, 200, (bot - cy) * 0.9, 0, 0, TAU); ctx.fillStyle = d.belly; ctx.fill();
    if (!f.dolphin && !f.whale && !f.shark) { ctx.strokeStyle = K.rgba(tone(d.skin, { l: -0.18 }), 0.55); ctx.lineWidth = 3; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(250 + i * 28, cy - 40 + j * 30 + (i % 2) * 15, 14, Math.PI * 0.6, Math.PI * 1.4); ctx.stroke(); } }
  });
  pattern(ctx, d, bb, bbox);
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  stroke(ctx, d, [[205, cy - 45], [190, cy], [205, cy + 40]], { w: d.lw * 0.5, alpha: 0.7 });
  shape(ctx, d, [[225, cy + 20], [285, cy + 40], [250, cy + 70]], tone(tailCol, { l: 0.05 }), { smooth: true });
  face(ctx, d, 165, cy - 18, 62, { eyeY: -0.15, mouthY: 0.5, fang: f.shark });
  H.front(a);
  return a;
}

// ── Serpente / verme / enguia / dragão oriental ──
function serpent(ctx, d, H) {
  const f = d.f;
  const pts = f.worm ? [[420, 440], [470, 360], [330, 380], [215, 285]] : [[450, 430], [500, 330], [290, 470], [215, 270]];
  const w1 = f.worm ? 78 : 62 + d.st * 6;
  const a = { head: [200, 225, 58], top: [195, 170], back: [330, 330], tail: [450, 420], forehead: [190, 190], side: [320, 330], ground: GROUND, w: 300 };
  H.back(a);
  if (f.hood) shape(ctx, d, [[150, 290], [130, 180], [200, 120], [280, 170], [270, 290], [215, 300]], d.second, { smooth: true });
  if (f.wings) wings(ctx, d, { side: [300, 320] }, 'dragon');
  const [bb, bbox] = taper(pts, 10, w1, { n: 40, ease: t => Math.pow(t, 0.55) });
  paint(ctx, d, bb, d.skin, bbox, { gloss: false });
  clipTo(ctx, bb, () => {
    const [belly] = taper(pts, 4, w1 * 0.55, { n: 40, ease: t => Math.pow(t, 0.55), shift: -0.9 });
    ctx.beginPath(); belly(ctx); ctx.fillStyle = d.belly; ctx.fill();
    if (f.pattern === 'diamonds' || f.pattern === 'bands') for (let k = 1; k < 9; k++) { const p = K.bez(pts, k / 10); ctx.beginPath(); ctx.ellipse(p[0], p[1], 10 + k * 1.5, 7 + k, 0, 0, TAU); ctx.fillStyle = K.rgba(d.mark, 0.85); ctx.fill(); }
  });
  ctx.beginPath(); bb(ctx); ctx.lineWidth = d.lw; ctx.strokeStyle = d.line; ctx.stroke();
  if (f.worm) for (let k = 1; k < 10; k++) { const t = k / 10.5; const p = K.bez(pts, t); const [dx, dy] = K.dir(pts, t); const w = (10 + (w1 - 10) * Math.pow(t, 0.55)) / 2; stroke(ctx, d, [[p[0] - dy * w, p[1] + dx * w], [p[0] + dy * w, p[1] - dx * w]], { w: d.lw * 0.45, alpha: 0.7 }); }
  if (f.finback) for (let k = 0; k < 5; k++) { const p = K.bez(pts, 0.3 + k * 0.12); shape(ctx, d, [[p[0] - 12, p[1] - 18], [p[0], p[1] - 45], [p[0] + 16, p[1] - 16]], d.second, { smooth: true, gloss: false }); }
  if (f.legs) for (let k = 0; k < 4; k++) { const p = K.bez(pts, 0.25 + k * 0.18); oval(ctx, d, p[0], p[1] + 30, 10, 10, tone(d.skin, { l: -0.08 }), { gloss: false }); }
  // cabeça
  H.head(a);
  if (f.horns) horns(ctx, d, 205, 235, 60, f.horns);
  if (f.whiskers) for (const s of [0, 1]) limb(ctx, d, [[165, 250 + s * 10], [110, 270 + s * 20], [95, 320 + s * 15]], 7, 2, d.accent, { gloss: false, capEnd: false });
  const [hb, hbox] = E(200, 235, f.worm ? 58 : 64, f.worm ? 56 : 48, -0.15);
  paint(ctx, d, hb, d.skin, hbox);
  if (f.mane) for (let k = 0; k < 5; k++) shape(ctx, d, [[220 + k * 12, 200 + k * 8], [262 + k * 14, 170 + k * 14], [240 + k * 12, 215 + k * 10]], d.f.maneColor || d.accent, { gloss: false });
  if (f.antennae) for (const s of [0, 1]) { limb(ctx, d, [[195 + s * 30, 195], [180 + s * 40, 140], [160 + s * 45, 125]], 5, 4, d.line, { line: 0 }); oval(ctx, d, 160 + s * 45, 125, 9, 9, d.accent); }
  face(ctx, d, 195, 232, 58, { eyeY: -0.2, mouthY: 0.4, noBlush: !f.worm });
  if (f.tongue) shape(ctx, d, [[150, 262], [112, 270], [100, 262], [110, 274], [100, 286], [114, 278], [150, 270]], '#e84a6a', { gloss: false, line: d.lw * 0.4 });
  H.front(a);
  return a;
}

module.exports = { quad, biped, bird, fish, serpent, wings, ears, horns, tail, leg, hand, pattern, GROUND };
