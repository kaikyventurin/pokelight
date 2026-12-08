'use strict';
// Treinador desenhado em vetor, com proporções de personagem de RPG de criaturas (cabeça perto de 1/4 da altura),
// sombreamento em camadas e todas as opções de personalização: pele, cabelo, cor do cabelo, olhos, roupa e acessório.
// Sistema de coordenadas: origem no peito; o desenho ocupa y de -150 (topo do chapéu) a 152 (sola) e x de -70 a 70.
const { createCanvas } = require('@napi-rs/canvas');
const K = require('./art/kit');
const { SKINS, HAIR_COLORS, OUTFITS, EYE_COLORS } = require('../data/cosmetics');

const { tone, mix, rgba, TAU } = K;
const D = { line: '#1b1230', lw: 2.6, st: 1, f: {}, r: Math.random };

const lightness = hex => { const n = parseInt(hex.slice(1), 16); return (Math.max(n >> 16, (n >> 8) & 255, n & 255) + Math.min(n >> 16, (n >> 8) & 255, n & 255)) / 510; };
const P = (ctx, build, fill, box, o = {}) => K.paint(ctx, D, build, fill, box, { gloss: false, shade: 0.32, ...o });
const poly = (ctx, pts, fill, o = {}) => { const [b, box] = K.poly(pts, o.smooth ?? true); P(ctx, b, fill, box, o); return b; };
const oval = (ctx, x, y, rx, ry, fill, o = {}) => { const [b, box] = K.E(x, y, rx, ry, o.rot || 0); P(ctx, b, fill, box, o); return b; };
const limb = (ctx, pts, w0, w1, fill, o = {}) => { const [b, box] = K.taper(pts, w0, w1, o); P(ctx, b, fill, box, o); return b; };
const line = (ctx, pts, w = 2, color = D.line, alpha = 1) => K.stroke(ctx, D, pts, { w, color, alpha });

// ── Cabelo ──
// franja em mechas pontudas: lista alternando [vale, ponta] da direita para a esquerda
function bangs(c, locks) {
  let prev = [36, -82];
  for (const p of locks) { c.quadraticCurveTo((prev[0] + p[0]) / 2 + 1, Math.min(prev[1], p[1]) + 2, p[0], p[1]); prev = p; }
}
const LOCKS = {
  curto: [[29, -97], [23, -79], [15, -95], [7, -81], [-1, -96], [-9, -80], [-17, -95], [-25, -81], [-31, -92], [-36, -80]],
  espetado: [[30, -100], [26, -74], [16, -98], [8, -76], [-2, -100], [-10, -74], [-18, -98], [-27, -77], [-32, -94], [-37, -78]],
  longo: [[30, -100], [20, -84], [8, -104], [-6, -86], [-16, -100], [-26, -82], [-33, -94], [-37, -74]],
  chanel: [[30, -88], [20, -84], [10, -88], [0, -84], [-10, -88], [-20, -84], [-30, -88], [-37, -76]],
};

function hairTop(ctx, look, hc) {
  const style = look.hair;
  if (style === 'careca') {
    const b = c => { c.moveTo(-32, -92); c.bezierCurveTo(-33, -126, 33, -126, 32, -92); c.quadraticCurveTo(16, -102, 0, -103); c.quadraticCurveTo(-16, -102, -32, -92); c.closePath(); };
    ctx.save(); ctx.globalAlpha = 0.6; P(ctx, b, hc, [-33, -124, 66, 32], { line: 0, shade: 0.2 }); ctx.restore();
    return;
  }
  let b;
  if (style === 'espetado') {
    const top = [[-36, -80], [-47, -104], [-35, -108], [-42, -130], [-21, -122], [-17, -146], [0, -128], [11, -150], [17, -127], [37, -140], [31, -114], [48, -110], [36, -82]];
    b = c => { c.moveTo(...top[0]); for (const p of top.slice(1)) c.lineTo(...p); bangs(c, LOCKS.espetado); c.closePath(); };
  } else if (style === 'cacheado') {
    b = c => {
      c.moveTo(-38, -84); c.bezierCurveTo(-46, -130, 46, -130, 38, -84);
      for (let k = 0; k < 6; k++) { const x0 = 38 - k * 12.7; c.quadraticCurveTo(x0 - 6, -78 - (k % 2) * 4, x0 - 12.7, -86); }
      c.closePath();
    };
  } else {
    const locks = LOCKS[style] || LOCKS.curto;
    b = c => { c.moveTo(-37, -80); c.bezierCurveTo(-41, -120, -19, -133, 3, -131); c.bezierCurveTo(26, -131, 41, -117, 37, -82); bangs(c, locks); c.closePath(); };
  }
  P(ctx, b, hc, [-46, -150, 94, 74], { shade: 0.28 });
  // brilho de anime em faixa
  ctx.save(); ctx.beginPath(); b(ctx); ctx.clip();
  ctx.strokeStyle = rgba(tone(hc, { l: 0.35 }), 0.55); ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [a0, a1] of [[1.12, 1.32], [1.4, 1.62], [1.7, 1.86]]) { ctx.beginPath(); ctx.ellipse(-2, -104, 24, 11, -0.08, Math.PI * a0, Math.PI * a1); ctx.stroke(); }
  if (style === 'cacheado') { ctx.fillStyle = rgba(tone(hc, { l: -0.2 }), 0.5); for (const [x, y] of [[-24, -110], [-6, -118], [14, -116], [28, -104], [-30, -96], [4, -100]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); } }
  ctx.restore();
  ctx.beginPath(); b(ctx); ctx.lineWidth = D.lw; ctx.strokeStyle = D.line; ctx.lineJoin = 'round'; ctx.stroke();
  // mechas laterais na frente das orelhas
  if (['curto', 'espetado', 'rabo', 'coque'].includes(style)) for (const s of [-1, 1]) limb(ctx, [[s * 33, -94], [s * 36, -80], [s * 34, -66]], 11, 2, tone(hc, { l: -0.04 }), { capEnd: false });
  if (style === 'longo' || style === 'chanel') for (const s of [-1, 1]) limb(ctx, [[s * 32, -96], [s * 40, -72], [s * (style === 'longo' ? 42 : 38), style === 'longo' ? -24 : -54]], 15, 4, tone(hc, { l: s > 0 ? -0.06 : 0 }), { capEnd: false });
}

function hairBack(ctx, look, hc, stage) {
  const style = look.hair; const dark = tone(hc, { l: -0.1 });
  if (stage === 'body') {
    // cabelo comprido cai atrás dos ombros
    if (style === 'longo') poly(ctx, [[-40, -104], [-48, -60], [-50, -10], [-38, 2], [-26, -12], [0, -6], [26, -12], [38, 2], [50, -10], [48, -60], [40, -104]], dark);
    if (style === 'rabo') { limb(ctx, [[22, -116], [62, -110], [66, -62], [46, -26]], 30, 6, dark, { capEnd: false }); }
    return;
  }
  // volume atrás da cabeça
  if (style === 'cacheado') for (const [x, y, r] of [[-38, -72, 14], [38, -72, 14], [-42, -94, 15], [42, -94, 15], [-30, -118, 16], [30, -118, 16], [0, -126, 18], [-40, -54, 11], [40, -54, 11]]) oval(ctx, x, y, r, r, dark, { shade: 0.2 });
  if (style === 'chanel') poly(ctx, [[-40, -104], [-44, -70], [-40, -50], [-24, -52], [24, -52], [40, -50], [44, -70], [40, -104]], dark);
  if (style === 'coque') { oval(ctx, 0, -134, 17, 15, dark); oval(ctx, 0, -120, 12, 4, '#e04f7a', { shade: 0 }); }
  if (style === 'rabo') oval(ctx, 26, -114, 8, 8, '#e04f7a', { shade: 0 });
}

// ── Rosto ──
function eye(ctx, x, y, iris, side) {
  ctx.save();
  const white = c => { c.moveTo(x - 8.5, y - 1); c.quadraticCurveTo(x - 2, y - 9.5, x + 8.5, y - 2.5); c.quadraticCurveTo(x + 7, y + 7.5, x, y + 7); c.quadraticCurveTo(x - 7, y + 6.5, x - 8.5, y - 1); c.closePath(); };
  ctx.beginPath(); white(ctx); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
  const ix = x + side * 0.6; const g = ctx.createLinearGradient(ix, y - 7, ix, y + 7);
  g.addColorStop(0, tone(iris, { l: -0.25 })); g.addColorStop(0.55, iris); g.addColorStop(1, tone(iris, { l: 0.22 }));
  ctx.beginPath(); ctx.ellipse(ix, y + 0.5, 5.4, 7, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.ellipse(ix, y + 0.8, 2.5, 3.4, 0, 0, TAU); ctx.fillStyle = '#140d1f'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 6, 10, 4, 0, 0, TAU); ctx.fillStyle = 'rgba(40,20,60,0.22)'; ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(ix - 1.8, y - 2.4, 1.9, 2.3, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + 2, y + 3, 0.9, 0, TAU); ctx.fill();
  ctx.restore();
  // cílios superiores grossos e inferiores finos
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1230';
  ctx.beginPath(); ctx.moveTo(x - 9.5, y - 0.5); ctx.quadraticCurveTo(x - 2, y - 10.5, x + 9.5, y - 3); ctx.lineWidth = 3.2; ctx.stroke();
  const ox = side > 0 ? x + 9.5 : x - 9.5;
  ctx.beginPath(); ctx.moveTo(ox, side > 0 ? y - 3 : y - 0.5); ctx.lineTo(ox + side * 3, side > 0 ? y - 6.5 : y - 3.5); ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y + 6.6); ctx.quadraticCurveTo(x, y + 8.4, x + 6, y + 6.2); ctx.lineWidth = 1.1; ctx.globalAlpha = 0.6; ctx.stroke();
  ctx.restore();
}

function face(ctx, look, skin, hc) {
  const iris = (EYE_COLORS.find(x => x.id === look.eyes) || EYE_COLORS[0]).color;
  for (const s of [-1, 1]) eye(ctx, s * 13, -79, iris, s);
  // sobrancelhas
  const brow = mix(tone(hc, { l: -0.15 }), '#2a1d22', 0.35);
  for (const s of [-1, 1]) line(ctx, [[s * 6, -91], [s * 13, -94], [s * 20, -91.5]], 2.6, brow);
  // nariz, boca e bochechas
  line(ctx, [[1.5, -70], [2.5, -67], [0, -66]], 1.4, tone(skin, { l: -0.3 }), 0.8);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-6.5, -60.5); ctx.quadraticCurveTo(0, -54, 6.5, -60.5); ctx.quadraticCurveTo(0, -58.5, -6.5, -60.5); ctx.closePath();
  ctx.fillStyle = '#7a2b3e'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#4a1a2a'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,170,0.3)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 21, -67.5, 6, 3, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ── Acessórios ──
function hat(ctx, look, o) {
  const a = look.accessory;
  if (a === 'bone') {
    const dome = c => { c.moveTo(-37, -100); c.bezierCurveTo(-39, -140, 39, -140, 37, -100); c.quadraticCurveTo(0, -108, -37, -100); c.closePath(); };
    P(ctx, dome, o.color, [-39, -136, 78, 36]);
    line(ctx, [[0, -133], [0, -104]], 1.6, tone(o.color, { l: -0.25 }), 0.7);
    oval(ctx, 0, -116, 8, 7, o.accent, { line: 1.8 });
    oval(ctx, 10, -101, 36, 7.5, tone(o.color, { l: -0.12 }));
  } else if (a === 'gorro') {
    const dome = c => { c.moveTo(-38, -98); c.bezierCurveTo(-40, -146, 40, -146, 38, -98); c.closePath(); };
    P(ctx, dome, o.accent, [-40, -140, 80, 42]);
    ctx.save(); ctx.beginPath(); dome(ctx); ctx.clip(); ctx.strokeStyle = rgba(tone(o.accent, { l: -0.25 }), 0.5); ctx.lineWidth = 2; for (let x = -32; x <= 32; x += 8) { ctx.beginPath(); ctx.moveTo(x, -98); ctx.lineTo(x * 0.85, -140); ctx.stroke(); } ctx.restore();
    const [rb, rbox] = K.poly([[-40, -108], [40, -108], [41, -95], [-41, -95]], false);
    P(ctx, rb, o.color, rbox);
    oval(ctx, 0, -143, 10, 10, o.color);
  } else if (a === 'chapeu') {
    oval(ctx, 0, -104, 64, 13, '#8a6240');
    const crown = c => { c.moveTo(-34, -106); c.bezierCurveTo(-36, -142, 36, -142, 34, -106); c.quadraticCurveTo(0, -100, -34, -106); c.closePath(); };
    P(ctx, crown, '#9b7048', [-36, -140, 72, 40]);
    ctx.save(); ctx.beginPath(); crown(ctx); ctx.clip(); ctx.fillStyle = o.accent; ctx.fillRect(-40, -116, 80, 9); ctx.restore();
    ctx.beginPath(); crown(ctx); ctx.lineWidth = D.lw; ctx.strokeStyle = D.line; ctx.stroke();
  } else if (a === 'coroa') {
    const pts = [[-24, -120], [-28, -146], [-13, -132], [0, -152], [13, -132], [28, -146], [24, -120]];
    poly(ctx, pts, '#f2c94c', { smooth: false, gloss: true });
    for (const [x, c] of [[-14, '#e0485a'], [0, '#7c5cff'], [14, '#2fb8a6']]) oval(ctx, x, -126, 3.6, 3.6, c, { line: 1.2, shade: 0 });
  }
}

function glasses(ctx) {
  ctx.save();
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(s * 13, -79, 11.5, 9.5, 0, 0, TAU);
    ctx.fillStyle = 'rgba(170,210,255,0.22)'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#1b1230'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 7, -84); ctx.lineTo(s * 10, -86); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-2, -81); ctx.quadraticCurveTo(0, -84, 2, -81); ctx.lineWidth = 2.4; ctx.strokeStyle = '#1b1230'; ctx.stroke();
  ctx.restore();
}

// ── Treinador completo ──
// desenha numa camada própria e aplica uma luz de contorno, para destacar sobre os fundos escuros dos cartões
function drawTrainer(ctx, cx, cy, s, look = {}) {
  const W = Math.ceil(170 * s); const H = Math.ceil(320 * s);
  const layer = createCanvas(W, H);
  paintTrainer(layer.getContext('2d'), W / 2, 160 * s, s, look);
  ctx.save();
  ctx.shadowColor = 'rgba(214,200,255,0.55)'; ctx.shadowBlur = 12 * s;
  ctx.drawImage(layer, cx - W / 2, cy - 160 * s);
  ctx.restore();
}

function paintTrainer(ctx, cx, cy, s, look) {
  const skin = (SKINS.find(x => x.id === look.skin) || SKINS[1]).color;
  const hc = (HAIR_COLORS.find(x => x.id === look.hairColor) || HAIR_COLORS[1]).color;
  const o = OUTFITS.find(x => x.id === look.outfit) || OUTFITS[0];
  const dark = K.tone(o.color, {}) && lightness(o.color) < 0.3;
  const pants = o.pants || (dark ? '#4a5582' : mix(tone(o.color, { l: -0.28, s: -0.3 }), '#2c2445', 0.5));
  const shoe = o.shoe || tone(o.color, { l: -0.05 });
  const shirt = o.shirt || o.accent;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // sombra no chão
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 151, 58, 10, 0, 0, TAU); ctx.fill();

  hairBack(ctx, look, hc, 'body');
  // pernas e tênis
  for (const sd of [-1, 1]) {
    limb(ctx, [[sd * 15, 38], [sd * 17, 90], [sd * 19, 137]], 27, 20, sd < 0 ? pants : tone(pants, { l: -0.05 }), { capEnd: false });
    line(ctx, [[sd * 12, 92], [sd * 20, 90]], 1.4, tone(pants, { l: -0.25 }), 0.7);
    const sh = [[sd * 37, 151], [sd * 38, 140], [sd * 26, 132], [sd * 10, 134], [sd * 5, 145], [sd * 7, 152]];
    poly(ctx, sh, shoe, { gloss: true });
    line(ctx, [[sd * 36, 148.5], [sd * 7, 149.5]], 3.2, '#f4f1fa');
    line(ctx, [[sd * 14, 137], [sd * 24, 136]], 1.6, o.accent);
  }
  // tronco: camiseta + jaqueta aberta
  const torso = [[-24, -47], [24, -47], [42, -39], [45, -24], [39, 8], [35, 48], [-35, 48], [-39, 8], [-45, -24], [-42, -39]];
  const tb = poly(ctx, torso, o.color);
  K.clipTo(ctx, tb, () => {
    const [sb] = K.poly([[-12, -48], [12, -48], [9, 50], [-9, 50]]); ctx.beginPath(); sb(ctx); ctx.fillStyle = shirt; ctx.fill();
    ctx.fillStyle = rgba(tone(shirt, { l: -0.2 }), 0.35); ctx.fillRect(-12, 10, 24, 40);
    ctx.fillStyle = tone(o.color, { l: -0.15 }); ctx.fillRect(-46, 36, 92, 14);
    ctx.strokeStyle = rgba(tone(o.color, { l: 0.25 }), 0.6); ctx.lineWidth = 1.6;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 12, -46); ctx.lineTo(sd * 9, 36); ctx.stroke(); }
  });
  ctx.beginPath(); tb(ctx); ctx.lineWidth = D.lw; ctx.strokeStyle = D.line; ctx.stroke();
  for (const sd of [-1, 1]) line(ctx, [[sd * 12, -46], [sd * 9, 36]], 2, D.line, 0.8);
  // bolso e alça de mochila
  if (['aventureiro', 'floresta'].includes(o.id)) for (const sd of [-1, 1]) limb(ctx, [[sd * 30, -44], [sd * 24, -10], [sd * 22, 30]], 8, 7, '#4a3a2a', { capEnd: false, capStart: false, line: 1.8 });
  // cinto
  poly(ctx, [[-33, 38], [33, 38], [33, 47], [-33, 47]], '#2b2238', { smooth: false });
  poly(ctx, [[-6, 37], [6, 37], [6, 48], [-6, 48]], '#e3bd5a', { smooth: false, line: 1.6 });
  // faixa de herói
  if (look.accessory === 'faixa') { poly(ctx, [[-42, -36], [-30, -45], [40, 30], [30, 40]], '#f2c94c', { smooth: false, gloss: true }); oval(ctx, -2, -4, 8, 8, '#e0485a', { line: 1.8 }); }
  // braços: esquerdo relaxado, direito com a mão na cintura
  const sleeve = tone(o.color, { l: -0.03 });
  limb(ctx, [[-40, -36], [-50, -12], [-53, 8]], 21, 18, sleeve);
  limb(ctx, [[-53, 8], [-55, 26], [-53, 38]], 18, 15, sleeve);
  oval(ctx, -53, 39, 9, 4.5, o.accent, { line: 2 });
  oval(ctx, -53, 49, 8.5, 10, skin, { shade: 0.25 });
  line(ctx, [[-48, 44], [-46, 50]], 1.6, tone(skin, { l: -0.3 }), 0.7);
  limb(ctx, [[40, -36], [55, -14], [61, 4]], 21, 18, tone(sleeve, { l: -0.05 }));
  limb(ctx, [[61, 4], [53, 22], [40, 32]], 18, 15, tone(sleeve, { l: -0.05 }));
  oval(ctx, 41, 32, 5, 9, o.accent, { line: 2, rot: -0.9 });
  oval(ctx, 33, 35, 9, 8, skin, { shade: 0.25, rot: -0.5 });
  // pescoço e gola
  poly(ctx, [[-8, -62], [8, -62], [9, -43], [-9, -43]], tone(skin, { l: -0.04 }), { smooth: false });
  K.clipTo(ctx, K.poly([[-9, -62], [9, -62], [9, -43], [-9, -43]], false)[0], () => { ctx.fillStyle = rgba(tone(skin, { l: -0.3 }), 0.45); ctx.beginPath(); ctx.ellipse(0, -60, 14, 7, 0, 0, TAU); ctx.fill(); });
  for (const sd of [-1, 1]) poly(ctx, [[sd * 22, -48], [sd * 5, -45], [sd * 13, -30]], tone(o.color, { l: 0.08 }), { smooth: false });
  // cabeça
  hairBack(ctx, look, hc, 'head');
  for (const sd of [-1, 1]) oval(ctx, sd * 31, -80, 5.5, 8.5, tone(skin, { l: -0.03 }));
  const head = c => { c.moveTo(-31, -92); c.bezierCurveTo(-32, -70, -19, -54, 0, -52); c.bezierCurveTo(19, -54, 32, -70, 31, -92); c.bezierCurveTo(31, -129, -31, -129, -31, -92); c.closePath(); };
  P(ctx, head, skin, [-32, -122, 64, 70], { shade: 0.22 });
  face(ctx, look, skin, hc);
  hairTop(ctx, look, hc);
  if (look.accessory === 'oculos') glasses(ctx);
  hat(ctx, look, o);
  ctx.restore();
}

module.exports = { drawTrainer };
