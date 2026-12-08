'use strict';
// Arte vetorial dos primais: cada espécie recebe um arquétipo de corpo, variações próprias,
// paleta derivada dos tipos e enfeites de elemento. O estágio evolutivo muda proporções, olhar e tamanho.
const { createCanvas } = require('@napi-rs/canvas');
const K = require('./kit');
const A = require('./bodies_a');
const B = require('./bodies_b');
const { SPECIES } = require('../../data/species');
const { BY_EMOJI } = require('../../data/art');

const { tone, mix, rgba, oval, shape, limb, stroke, sparkle, TAU } = K;
const GROUND = A.GROUND;
const ARCH = { quad: A.quad, biped: A.biped, bird: A.bird, fish: A.fish, serpent: A.serpent, insect: B.insect, crab: B.crab, mollusk: B.mollusk, spirit: B.spirit, plant: B.plant, golem: B.golem };

const PAL = {
  neutro: ['#d8c3a5', '#fff4e0', '#8a6a4a', '#7a4a2a'],
  chama: ['#f06a3b', '#ffe0a3', '#ffcd3c', '#e0a020'],
  mare: ['#4f9fe6', '#e3f4ff', '#1f5fae', '#1d6fd1'],
  flora: ['#68c060', '#eaf8c9', '#2f7d3a', '#3f9b2f'],
  raio: ['#f6cf3a', '#fff7cf', '#3b3552', '#d18a00'],
  gelo: ['#a6e6f5', '#ffffff', '#3fa9cf', '#2b9fc9'],
  terra: ['#c08f59', '#efd8ad', '#6b4a2b', '#8a5a2b'],
  vento: ['#bcd9f6', '#ffffff', '#5f8fcf', '#3f7fcf'],
  toxina: ['#9f63d6', '#ead6ff', '#6ee07f', '#7a2fc0'],
  mente: ['#f28ac4', '#ffe3f2', '#8d4bd3', '#c02c8a'],
  sombra: ['#4a4460', '#8b84a6', '#f0c440', '#f0c440'],
  luz: ['#ffe7a2', '#fffbea', '#f3b33a', '#e8a317'],
  metal: ['#aab7c7', '#e6ecf3', '#5c6b7f', '#3f7fbf'],
  bruto: ['#d65d4c', '#f8cda4', '#7b2b23', '#a0201a'],
  espectro: ['#8e6bd9', '#dcd0ff', '#3e2b78', '#58e0d0'],
  draco: ['#5c63d8', '#cdd0ff', '#e8b94b', '#e8b94b'],
};


// ── Ajustes por espécie: dão a cada evolução um corpo, proporção e detalhe próprios ──
const BY_ID = {
  fagulho: { tail: 'flametail', ears: 'fin', snout: 'short', headScale: 1.12 },
  labareon: { tail: 'flametail', snout: 'long', horns: 'horns', spines: 1 },
  pyrodraco: { color: '#f06a3b' },
  gotinho: { cheeks: '#ffffff' },
  marolha: { pattern: 'spots' },
  tsunarca: {},
  ramagem: { ears: 'pointy' },
  pipiu: {},
  ventarol: { fly: 1 },
  tempestor: { fly: 1 },
  roedaz: { tall: 0 },
  faiscol: { color: '#f6cf3a' },
  voltarde: { tall: 1, tail: 'zigzag', tailColor: '#f6cf3a', cheeks: '#ff6b6b' },
  montaurus: { ore: '#cfd8e6', moss: 0 },
  pecanhar: { hood: 1, pattern: 'bands' },
  lamentur: { bones: 1 },
  gelinho: { scarf: '#4f9fe6' },
  hipnoz: { ring: 1 },
  aureol: {},
  escamito: {},
  draquelon: { heavy: 1, lizard: 1 },
  wyrmaro: {},
  fungaris: { capColor: '#9f63d6', dotColor: '#d9ff9c' },
  cogumelim: { capColor: '#e8434f' },
  leviatar: { finback: 1, whiskers: 1, horns: 'dragon', tongue: 0, pattern: 0 },
  noctivo: {},
  kitsunar: { tall: 1, tailLen: 1.35, mane: 1, maneColor: '#dcd0ff' },
  cactuspina: { petalColor: '#8e6bd9' },
  lobravo: { heavy: 1, tall: 0, mane: 1 },
  bufador: {},
  cristalito: { cluster: 1 },
  saltareu: { small: 0 },
  lebrontes: { arch: 'biped', small: 0, muscle: 1, ears: 'long', tail: 'puff', gloves: '#e8434f', snout: 'short' },
  carapintada: { shellColor: '#4fae4c' },
  escudalia: { horn: 1, shellColor: '#9aa6b8' },
  melzumba: {},
  rainhamel: { crown: '#ffd23f' },
  ronquinho: {},
  lesmico: {},
  caracoleiro: { shellColor: '#c08f59' },
  conchalorde: { metal: 1, crown: '#ffd23f' },
  esquilucio: { small: 0 },
  copaplana: { small: 0, tailLen: 1.4, wings: 'fairy' },
  penumbruja: {},
  sabiorujo: { fly: 1, crest: 1 },
  galhinho: { small: 1, tall: 0 },
  coroamusgo: { blossom: 1, canopy: 1, canopyColor: '#7acb6a' },
  fiandeira: {},
  tecelugubre: { web: 1 },
  cavermelho: { horns: 'horns' },
  tunelorme: { horns: 'dragon', antennae: 0 },
  geodelio: { cluster: 1 },
  ametistor: { cluster: 1, crown: '#ffd23f' },
  bigornado: { metal: 1 },
  forjolosso: { furnace: 1 },
  focalhao: { slim: 0 },
  morsardico: { whale: 1, dolphin: 0, slim: 0 },
  tartarugao: { small: 0, heavy: 1, palm: 0 },
  barbatrom: {},
  mandibrava: { whale: 1 },
  gaivolim: { crest: 0, color: '#f6f6fb' },
  rajamar: { fly: 1, color: '#f6f6fb' },
  albatrovao: { fly: 1 },
  lontrova: { tiny: 0 },
  correntarca: { tiny: 0, muscle: 1 },
  galopira: {},
  ticaozinho: { small: 1 },
  caorvao: { ears: 'pointy', tall: 1 },
  cerbrasa: { heavy: 1, tall: 0, mane: 1 },
  fenixgalo: { fly: 1, crest: 1, comb: 0 },
  pinguerreiro: { crest: 1 },
  imperalto: { crest: 1, crestColor: '#ffd23f', headColor: '#2d3150' },
  cabriscal: { small: 1 },
  montecorno: {},
  ursoborrasca: {},
  ursinevo: { small: 1, heavy: 0 },
  candelabrume: { variant: 'candle' },
  fatuomor: { variant: 'flame' },
  cavalassombro: { plume: '#8e6bd9' },
  sentinecrio: { emblem: '#ffd23f', wisp: '#58e0d0' },
  solarabeu: { horn: 1 },
  kheprion: { horn: 1, crown: '#ffd23f' },
  grifinho: { fly: 0 },
  grifalco: { fly: 1 },
  grifimperador: { fly: 1, crown: '#ffd23f' },
  dracolito: { spines: 1 },
  escamarte: { heavy: 1, spines: 1 },
  cataclyx: { spines: 1 },
  constelar: {},
  laminho: {},
  espadaco: { gem: '#e8434f' },
  katanyx: { variant: 'blade', plume: 0, katana: 1, gem: '#8e6bd9' },
  lanuvem: { small: 0, canopyColor: '#fff2a8' },
  carneirtrovao: { canopyColor: '#ffe680' },
  besourinho: {},
  rinobesouro: { horn: 1 },
  herculeo: { horn: 1, shellColor: '#5c6b7f' },
  espinhabaia: { spineColor: '#9f63d6' },
  enguilim: { worm: 0, finback: 1, tongue: 0, pattern: 0 },
  choquenguia: { finback: 1, tongue: 0, pattern: 'bands' },
  voltenguia: { finback: 1, tongue: 0, horns: 'dragon', whiskers: 1, pattern: 0 },
  tatui: { shell: 1, small: 1, ears: 'small', tail: 'stub', snout: 'short', spines: 0 },
  tatubrasa: { shell: 1, small: 0, ears: 'small', tail: 'thin', snout: 'short', spines: 0 },
  fornatatu: { shell: 1, small: 0, heavy: 1, ears: 'small', tail: 'spike', snout: 'short', spines: 0 },
  nevulpi: { small: 1 },
  albivulpe: { tall: 1 },
  auroravulpe: { tall: 1, tailLen: 1.35, mane: 1 },
  agourel: {},
  corvoraculo: { fly: 1, crest: 1 },
  macaraio: { tiny: 0 },
  penugem: { chick: 1 },
  serafinio: { crest: 1, crown: '#ffd23f' },
  felinorte: { tall: 1 },
  fidelcao: { heavy: 1 },
  vacarrao: {},
  patinhol: { chick: 1 },
  pecora: { pattern: 'spots' },
  dardorra: { pattern: 'stripes' },
  camalinho: { tail: 'curl', snout: 'short', pattern: 'spots' },
  camufloris: { tail: 'curl', snout: 'short', spines: 1 },
  represor: { heavy: 1, small: 0 },
  preguicalma: { tiny: 0 },
  troncombra: {},
  drusalto: { cluster: 1 },
  lumisporo: { capColor: '#ffe7a2', glowCap: 1 },
  fosfungo: { capColor: '#a6e6f5', glowCap: 1 },
  lodoborra: {},
  estrelamar: { color: '#ff8f6a' },
  astromar: { color: '#ff7a8a', trail: 1 },
  conchaforte: { shellColor: '#9aa6b8' },
  lulumbra: {},
  sonarfim: {},
  pistolao: { variant: 'lobster' },
  calderus: {},
  rinofornalha: {},
  mariposfera: { variant: 'moth' },
  formigueira: { crown: '#ffd23f' },
  glaciuivo: { heavy: 1, tall: 0, mane: 1 },
  mamutinho: { heavy: 0, small: 1 },
  nevassombro: { scarf: '#3e2b78' },
  falconevo: { crest: 0 },
  granizalcon: { fly: 1 },
  faraossario: { hood: '#e8b94b', muscle: 1 },
  sfingato: { tall: 1, color: '#e2c58c' },
  faraogato: { tall: 1, maneColor: '#3f6fd1' },
  ossuario: {},
  gargulito: { arch: 'biped', variant: 0, tiny: 1, wings: 'bat', horns: 'horns', tail: 'spike', color: '#9a96a8' },
  gargulon: { arch: 'biped', variant: 0, muscle: 1, wings: 'bat', horns: 'dragon', tail: 'spike', color: '#7d788f' },
  zepelino: { gondola: 1 },
  rabiolao: {},
  araracanto: { color: '#e8434f' },
  pirilampim: {},
  vagalumen: { horn: 1 },
  corniluz: { small: 1, tall: 0 },
  kirinarca: { maneColor: '#ffcd3c', tail: 'flametail' },
  lunelho: {},
  lunalebre: { small: 0, tall: 1 },
  carpinho: { whiskers: 1, color: '#ff8a5a' },
  koidraco: { finback: 1, wings: 0 },
  acumulator: {},
  guaxibandido: { small: 0, scarf: 1 },
  saltamurro: { muscle: 1, gloves: '#e8434f' },
  glacirion: { arch: 'quad', variant: 0, tall: 1, horns: 'dragon', spines: 1, spineColor: '#e8fbff', wings: 'dragon', tail: 'spike', ears: 'fin', slit: 1 },
  sylvanthra: { tall: 1, heavy: 0, horns: 'antlers', blossom: 1, canopy: 0, mane: 1, maneColor: '#7acb6a', tail: 'bushy', ears: 'pointy' },
  metallyth: { core: '#58e0d0' },
  zephyrion: {},
  venomarca: { arch: 'serpent', variant: 0, bones: 0, hood: 1, wings: 1, horns: 'dragon', tongue: 1, pattern: 'diamonds' },
  nevoarca: { arch: 'serpent', variant: 0, mane: 1, whiskers: 1, finback: 1, horns: 'dragon' },
  terranox: { arch: 'quad', variant: 0, heavy: 1, spines: 1, tail: 'spike', tailSpikes: 1, horns: 'dragon', snout: 'muzzle', ears: 'none', slit: 1 },
  abyssor: {},
  fulgurax: {},
};

// tipos que o próprio arquétipo já representa (não recebem enfeite repetido)
const EMBODIED = {
  flame: ['chama'], candle: ['chama'], lantern: ['chama'], sun: ['chama', 'luz'], volcano: ['chama', 'terra'],
  drop: ['mare'], wave: ['mare'], cloud: ['vento'], tornado: ['vento'], kite: ['vento'], balloon: ['vento'],
  crystal: ['mente'], eye: ['mente'], orb: ['mente'], snowflake: ['gelo'], cube: ['gelo'], snowman: ['gelo'],
  rock: ['terra'], mountain: ['terra'], gear: ['metal'], bolt: ['metal'], robot: ['metal'], brick: ['metal'], armor: ['metal'],
  blade: ['metal'], battery: ['metal', 'raio'], star: ['luz'], moon: [], galaxy: ['mente'], skull: ['espectro'], ghost: ['espectro'], mist: ['espectro'],
  hourglass: ['metal'], globe: ['terra'], ufo: ['metal'],
};
const OBJECT_ARCH = new Set(['spirit', 'plant', 'golem', 'mollusk', 'fish']);

// ── Cadeia evolutiva → estágio (0 filhote, 1 intermediário, 2 forma final) ──
const PREV = {};
for (const s of Object.values(SPECIES)) for (const e of [].concat(s.evo || [])) if (e?.to) PREV[e.to] = s.id;
function stageOf(sp) {
  if (sp.rarity === 'lendario' || sp.rarity === 'mitico') return 2;
  let before = 0; let c = sp.id; while (PREV[c]) { before++; c = PREV[c]; }
  let after = 0; c = sp.id; while (SPECIES[c]?.evo) { after++; c = [].concat(SPECIES[c].evo)[0].to; }
  if (!before && !after) return 1;
  if (!before) return 0;
  if (!after) return 2;
  return 1;
}

const norm = e => (e || '').replace(/️/g, '');

function design(sp) {
  const base = BY_EMOJI[norm(sp.emoji)] || ['quad', { ears: 'round', tail: 'thin' }];
  const over = BY_ID[sp.id] || {};
  const arch = over.arch || base[0];
  const f = { ...base[1], ...over };
  delete f.arch;
  for (const k of Object.keys(f)) if (f[k] === 0) delete f[k];
  const st = stageOf(sp);
  const r = K.rng(K.hash(sp.id));
  const [t1, t2] = sp.types;
  const p1 = PAL[t1] || PAL.neutro; const p2 = PAL[t2] || null;
  const jitter = (r() - 0.5) * 28;
  let skin = tone(p1[0], { h: jitter, s: st === 2 ? 0.04 : 0, l: st === 2 ? -0.04 : st === 0 ? 0.03 : 0 });
  if (f.color) skin = mix(f.color, skin, 0.25);
  const belly = f.belly || mix(p1[1], '#ffffff', 0.2);
  const second = p2 ? tone(p2[0], { h: jitter * 0.5 }) : tone(p1[2], { l: 0.12 });
  const accent = p1[2];
  const mark = f.mark || tone(skin, { l: -0.2, s: 0.05 });
  const iris = (st === 2 && p2) ? p2[3] : p1[3];
  const line = mix(tone(skin, { l: -0.42, s: -0.1 }), '#24183a', 0.55);
  // proporções por estágio: filhotes com cabeça maior, formas finais mais robustas
  if (arch === 'quad' || arch === 'biped') f.headScale = (f.headScale || 1) * [1.14, 1, 0.94][st];
  return { sp, arch, f, st, r, skin, belly, second, accent, mark, iris, line, lw: 7, types: sp.types, legend: sp.rarity === 'lendario' || sp.rarity === 'mitico' };
}

// ── Enfeites de elemento ──
function sprout(ctx, d, x, y) {
  limb(ctx, d, [[x, y + 14], [x + 4, y - 18], [x - 2, y - 40]], 9, 7, '#4f9f45', { gloss: false });
  for (const s of [-1, 1]) limb(ctx, d, [[x - 2, y - 36], [x + s * 28, y - 62], [x + s * 56, y - 50]], 1, 30, s < 0 ? '#7bd66a' : '#5fbf55', { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
}
function bolt(ctx, d, x, y, s = 1) {
  shape(ctx, d, [[x, y], [x + 22 * s, y - 34 * s], [x + 10 * s, y - 34 * s], [x + 26 * s, y - 64 * s], [x - 6 * s, y - 24 * s], [x + 6 * s, y - 24 * s], [x - 8 * s, y]], '#ffd93b', { smooth: false, glow: '#fff3a0', line: d.lw * 0.6 });
}
function shard(ctx, d, x, y, h, lean, col = '#dff6ff') {
  shape(ctx, d, [[x - h * 0.22, y + 6], [x + lean, y - h], [x + h * 0.22, y + 6]], col, { smooth: false, glow: 'rgba(200,240,255,0.8)', line: d.lw * 0.6 });
}
function wisp(ctx, d, x, y, s, col, alpha = 0.55) {
  ctx.save(); ctx.globalAlpha = alpha;
  const pts = [[x - s * 0.4, y], [x - s * 0.35, y - s * 0.6], [x + s * 0.1, y - s * 1.3], [x + s * 0.05, y - s * 0.5], [x + s * 0.4, y - s * 0.2], [x + s * 0.2, y + s * 0.3]];
  shape(ctx, d, pts, col, { smooth: true, line: 0, gloss: false, shade: 0 });
  ctx.restore();
}
function swirl(ctx, x, y, r, col, alpha = 0.7) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); for (let t = 0; t < Math.PI * 2.6; t += 0.1) { const rr = r * (1 - t / (Math.PI * 3.2)); const px = x + Math.cos(t) * rr; const py = y + Math.sin(t) * rr * 0.6; if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); ctx.restore();
}
function crown(ctx, d, x, y, col) {
  shape(ctx, d, [[x - 34, y], [x - 38, y - 34], [x - 18, y - 16], [x, y - 42], [x + 18, y - 16], [x + 38, y - 34], [x + 34, y]], col, { smooth: false });
  for (const dx of [-20, 0, 20]) oval(ctx, d, x + dx, y - 8, 5, 5, '#e8434f', { line: 0, gloss: false, shade: 0 });
}

function hooks(ctx, d) {
  const variant = d.f.variant;
  const embodied = new Set([...(EMBODIED[variant] || [])]);
  if (d.arch === 'plant' || d.f.canopy || d.f.leafback) embodied.add('flora');
  if (d.arch === 'fish' || d.f.finback) embodied.add('mare');
  if (variant === 'flame') embodied.add('chama');
  if (d.f.tail === 'zigzag') embodied.add('raio');
  if (d.f.wings) embodied.add('draco');
  const types = d.types.filter((t, i) => (i === 0 || d.st >= 1) && !embodied.has(t));
  const objectLike = OBJECT_ARCH.has(d.arch);
  const has = t => types.includes(t);
  const genericWings = d.f.wings && !['biped', 'bird', 'serpent', 'insect'].includes(d.arch);
  return {
    back(a) {
      if (d.f.web) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; for (let k = 0; k < 8; k++) { const ang = k * TAU / 8; ctx.beginPath(); ctx.moveTo(256, 230); ctx.lineTo(256 + Math.cos(ang) * 230, 230 + Math.sin(ang) * 200); ctx.stroke(); } for (let r = 50; r < 230; r += 45) { ctx.beginPath(); for (let k = 0; k <= 8; k++) { const ang = k * TAU / 8; const px = 256 + Math.cos(ang) * r; const py = 230 + Math.sin(ang) * r * 0.87; if (!k) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); } ctx.restore(); }
      if (genericWings) A.wings(ctx, d, a, d.f.wings === 1 ? 'dragon' : d.f.wings);
      const [bx, by] = a.back;
      if (has('sombra')) for (let k = 0; k < 3; k++) wisp(ctx, d, bx - 40 + k * 45, by + 10 - (k % 2) * 20, 50 + k * 8, '#3e2b78', 0.45);
      if (has('espectro')) for (let k = 0; k < 3; k++) wisp(ctx, d, a.head[0] - 90 + k * 90, a.head[1] + 40 - (k % 2) * 30, 46, k % 2 ? '#58e0d0' : '#b69cff', 0.4);
      if (has('vento')) { swirl(ctx, bx + 70, by - 20, 46, '#ffffff', 0.8); swirl(ctx, a.head[0] - 100, a.head[1] - 30, 34, '#dcebff', 0.7); }
      if (has('luz')) { const g = ctx.createRadialGradient(a.head[0], a.head[1], 10, a.head[0], a.head[1], 190); g.addColorStop(0, 'rgba(255,245,200,0.55)'); g.addColorStop(1, 'rgba(255,245,200,0)'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512); ctx.restore(); }
      if (!objectLike) {
        if (has('mare')) shape(ctx, d, [[bx - 38, by + 18], [bx - 2, by - 62], [bx + 22, by - 36], [bx + 46, by + 16]], tone('#4f9fe6', { l: 0.08 }), { smooth: true });
        if (has('gelo')) for (let k = 0; k < 3; k++) shard(ctx, d, bx - 40 + k * 38, by + 14, 46 + (k === 1 ? 22 : 0) + d.st * 8, 8 + k * 6);
        if (has('terra')) for (let k = 0; k < 2; k++) shape(ctx, d, [[bx - 50 + k * 55, by + 16], [bx - 44 + k * 55, by - 22], [bx - 18 + k * 55, by - 38], [bx + 6 + k * 55, by - 14], [bx + 4 + k * 55, by + 18]], tone('#a8794a', { l: k * 0.05 }), { smooth: false });
        if (has('draco') && !d.f.wings) A.wings(ctx, { ...d, st: 0, f: { ...d.f, wingColor: tone('#5c63d8', { l: 0.05 }) } }, a, 'dragon');
      }
    },
    head() {},
    front(a) {
      const [hx, hy, hr] = a.head; const [tx, ty] = a.top;
      if (!objectLike) {
        if (has('chama')) { if (a.tailTip) B.flameAt(ctx, d, a.tailTip[0], a.tailTip[1] + 8, 52 + d.st * 14); else B.flameAt(ctx, d, tx + 6, ty + 14, 46 + d.st * 10); }
        if (has('flora')) sprout(ctx, d, tx + 4, ty + 10);
        if (has('raio')) bolt(ctx, d, tx - 8, ty + 18, 0.8 + d.st * 0.15);
        if (has('metal')) { const [sx, sy] = a.side; shape(ctx, d, [[sx - 34, sy - 22], [sx + 30, sy - 26], [sx + 34, sy + 20], [sx - 30, sy + 24]], '#b8c3d2', { smooth: false, line: d.lw * 0.7 }); for (const [px, py] of [[sx - 22, sy - 12], [sx + 20, sy - 14], [sx - 18, sy + 14], [sx + 22, sy + 10]]) oval(ctx, d, px, py, 4, 4, '#eef2f7', { line: d.lw * 0.3, gloss: false, shade: 0 }); }
        if (has('bruto')) { const [sx, sy] = a.side; ctx.save(); ctx.translate(sx + 10, sy - 6); ctx.rotate(-0.5); shape(ctx, d, [[-28, -9], [28, -9], [28, 9], [-28, 9]], '#fbe6c8', { smooth: false, line: d.lw * 0.5 }); ctx.rotate(1.0); shape(ctx, d, [[-28, -9], [28, -9], [28, 9], [-28, 9]], '#fbe6c8', { smooth: false, line: d.lw * 0.5 }); ctx.restore(); }
      } else {
        if (has('chama')) for (let k = 0; k < 4; k++) oval(ctx, d, 90 + d.r() * 330, 80 + d.r() * 280, 6, 6, '#ffb347', { line: 0, glow: '#ffcf6a', gloss: false, shade: 0 });
        if (has('mare')) for (let k = 0; k < 4; k++) { const r = 8 + d.r() * 10; ctx.save(); ctx.beginPath(); ctx.arc(80 + d.r() * 350, 70 + d.r() * 260, r, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(160,210,255,0.85)'; ctx.stroke(); ctx.restore(); }
        if (has('gelo')) for (let k = 0; k < 4; k++) sparkle(ctx, 70 + d.r() * 370, 60 + d.r() * 280, 10 + d.r() * 8, '#dff8ff');
        if (has('terra')) for (let k = 0; k < 3; k++) shape(ctx, d, [[120 + k * 130, GROUND - 6], [128 + k * 130, GROUND - 24], [146 + k * 130, GROUND - 20], [150 + k * 130, GROUND - 4]], '#a8794a', { smooth: false, line: d.lw * 0.5 });
        if (has('raio')) for (let k = 0; k < 2; k++) bolt(ctx, d, 100 + k * 300, 140 + k * 40, 0.6);
        if (has('flora')) for (let k = 0; k < 3; k++) limb(ctx, d, [[100 + k * 150, 120 + (k % 2) * 200], [124 + k * 150, 104 + (k % 2) * 200]], 1, 38, '#7bd66a', { ease: t => Math.sin(t * Math.PI), capEnd: false, capStart: false });
      }
      if (has('raio')) for (let k = 0; k < 3; k++) sparkle(ctx, hx - hr * 1.6 + k * hr * 1.5, hy - hr * 1.2 + (k % 2) * hr * 0.6, 11, '#fff3a0');
      if (has('toxina')) for (let k = 0; k < 3; k++) { const px = hx + hr * 1.1 + k * 22; const py = hy - hr * 0.6 - k * 28; oval(ctx, d, px, py, 9 + k * 3, 9 + k * 3, k % 2 ? '#b77cf0' : '#7ee08a', { line: d.lw * 0.4, alpha: 0.85 }); }
      if (has('mente') && !['eye', 'crystal'].includes(variant)) { const [fx, fy] = a.forehead; shape(ctx, d, [[fx, fy - 14], [fx + 11, fy], [fx, fy + 14], [fx - 11, fy]], '#ff5fb0', { smooth: false, glow: '#ffb3dd', line: d.lw * 0.5 }); }
      if (has('luz') && !d.f.crown && d.f.horns !== 'unicorn') { ctx.save(); ctx.beginPath(); ctx.ellipse(tx, ty - 24, 46, 13, 0, 0, TAU); ctx.lineWidth = 10; ctx.strokeStyle = '#a9761a'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe27a'; ctx.shadowColor = '#fff3a0'; ctx.shadowBlur = 16; ctx.stroke(); ctx.restore(); for (let k = 0; k < 3; k++) sparkle(ctx, hx - hr * 1.4 + k * hr * 1.4, hy + hr * 0.6 - (k % 2) * hr * 1.4, 9); }
      if (d.f.crown) crown(ctx, d, tx, ty + 12, d.f.crown);
      if (d.f.glowCap) for (let k = 0; k < 6; k++) sparkle(ctx, 140 + d.r() * 230, 140 + d.r() * 120, 6 + d.r() * 6, '#fffbd0');
    },
  };
}

// ── Render ──
const SIZE = 512;

function draw(ctx, sp) {
  const d = design(sp);
  const fn = ARCH[d.arch] || A.quad;
  const floaty = ['spirit', 'fish'].includes(d.arch) || d.f.fly || (d.f.raptor && d.st === 2) || ['gear', 'hourglass'].includes(d.f.variant);
  const scale = [0.78, 0.9, 1][d.st];
  ctx.save();
  ctx.translate(256, GROUND); ctx.scale(scale, scale); ctx.translate(-256, -GROUND);
  // aura de lendários
  if (d.legend) {
    const g = ctx.createRadialGradient(256, 250, 30, 256, 250, 260);
    g.addColorStop(0, rgba(tone(d.second, { l: 0.2 }), 0.55)); g.addColorStop(0.6, rgba(d.accent, 0.18)); g.addColorStop(1, rgba(d.accent, 0));
    ctx.fillStyle = g; ctx.fillRect(-100, -100, 712, 712);
    for (let k = 0; k < 10; k++) sparkle(ctx, 40 + d.r() * 430, 30 + d.r() * 380, 6 + d.r() * 10, '#ffffff', 0.8);
  }
  // sombra no chão
  ctx.save();
  ctx.beginPath(); ctx.ellipse(256, GROUND + 6, floaty ? 110 : 150, floaty ? 14 : 20, 0, 0, TAU);
  ctx.fillStyle = floaty ? 'rgba(30,20,50,0.13)' : 'rgba(30,20,50,0.22)'; ctx.fill();
  ctx.restore();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  fn(ctx, d, hooks(ctx, d));
  ctx.restore();
  return d;
}

// PNG 512×512 com fundo transparente (quem chama guarda em cache)
function renderSpecies(id) {
  const sp = SPECIES[id];
  if (!sp) return null;
  // desenha numa área com folga e depois enquadra: nada (cauda, asa, chifre) fica cortado na borda
  const PAD = 256; const big = createCanvas(SIZE + PAD * 2, SIZE + PAD * 2);
  const bctx = big.getContext('2d');
  bctx.translate(PAD, PAD);
  try { draw(bctx, sp); } catch (e) { console.error(`[arte] falha ao desenhar ${id}:`, e.message); }
  const [x0, y0, x1, y1] = bounds(bctx, big.width, big.height, PAD);
  const M = 14;
  const k = Math.min(1, (SIZE - M * 2) / Math.max(1, x1 - x0), (SIZE - M * 2) / Math.max(1, y1 - y0));
  const mx = (x0 + x1) / 2; const my = (y0 + y1) / 2;
  const fit = (a, b, lo, hi) => { const na = (a - (a + b) / 2) * k + (a + b) / 2; const nb = (b - (a + b) / 2) * k + (a + b) / 2; return na < lo ? lo - na : nb > hi ? hi - nb : 0; };
  const dx = fit(x0, x1, M, SIZE - M); const dy = fit(y0, y1, M, SIZE - 4);
  const canvas = createCanvas(SIZE, SIZE);
  const ctx = canvas.getContext('2d');
  ctx.translate(mx + dx, my + dy); ctx.scale(k, k); ctx.translate(-mx - PAD, -my - PAD);
  ctx.drawImage(big, 0, 0);
  return canvas.toBuffer('image/png');
}

// caixa ocupada pelo desenho (ignora brilhos e sombras muito transparentes), em coordenadas da arte final
function bounds(ctx, w, h, pad) {
  const px = ctx.getImageData(0, 0, w, h).data;
  let x0 = w; let y0 = h; let x1 = 0; let y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (px[(y * w + x) * 4 + 3] > 70) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < x0) return [0, 0, SIZE, SIZE];
  return [x0 - pad, y0 - pad, x1 - pad, y1 - pad];
}

module.exports = { renderSpecies, design, stageOf, draw };
