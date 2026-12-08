'use strict';
// Verificação estática do projeto: dados coerentes, ícones existentes e emojis referenciados.
// Uso: npm run check
const fs = require('node:fs');
const path = require('node:path');
const { SPECIES, STARTERS } = require('../src/data/species');
const { MOVES } = require('../src/data/moves');
const { ITEMS } = require('../src/data/items');
const { TYPES, CHART } = require('../src/data/types');
const { ZONES, ARENAS, LEAGUE } = require('../src/data/world');
const { ICONS, ITEM_ICON, ZONE_ICON, CAT_ICON } = require('../src/util/emojis');
const { hasIcon } = require('../src/render/icons');
const { learnset } = require('../src/engine/stats');

const errors = [];
const err = m => errors.push(m);

// espécies
for (const sp of Object.values(SPECIES)) {
  for (const t of sp.types) if (!TYPES[t]) err(`Espécie ${sp.id}: tipo inválido ${t}`);
  if (sp.evo && !SPECIES[sp.evo.to]) err(`Espécie ${sp.id}: evolui para ${sp.evo.to}, que não existe`);
  if (sp.evo?.item && !ITEMS[sp.evo.item]) err(`Espécie ${sp.id}: item de evolução ${sp.evo.item} não existe`);
  for (const [, m] of sp.signature) if (!MOVES[m]) err(`Espécie ${sp.id}: golpe assinatura ${m} não existe`);
  if (learnset(sp.id).length < 4) err(`Espécie ${sp.id}: aprende menos de 4 golpes`);
}
if (STARTERS.length !== 3) err(`Esperava 3 iniciais, há ${STARTERS.length}`);
for (const m of Object.values(MOVES)) if (!TYPES[m.type]) err(`Golpe ${m.id}: tipo ${m.type} inválido`);
for (const [a, row] of Object.entries(CHART)) { if (!TYPES[a]) err(`Tabela: tipo ${a}`); for (const d of Object.keys(row)) if (!TYPES[d]) err(`Tabela: tipo ${d}`); }

// mundo
for (const z of ZONES) {
  for (const s of z.species) if (!SPECIES[s]) err(`Zona ${z.id}: espécie ${s} não existe`);
  for (const [it] of z.loot) if (!ITEMS[it]) err(`Zona ${z.id}: item ${it} não existe`);
}
for (const a of [...ARENAS, ...LEAGUE]) for (const [s] of a.team) if (!SPECIES[s]) err(`Líder ${a.leader}: espécie ${s} não existe`);

// ícones
for (const [k, icon] of Object.entries(ICONS)) if (!hasIcon(icon)) err(`Emoji ${k}: ícone ${icon}.svg não existe`);
for (const map of [ITEM_ICON, ZONE_ICON, CAT_ICON]) for (const v of Object.values(map)) if (!ICONS[v]) err(`Mapa de ícones aponta para chave inexistente: ${v}`);
for (const id of Object.keys(ITEMS)) if (!ITEM_ICON[id]) err(`Item ${id} sem ícone (ITEM_ICON)`);

// chaves de emoji usadas no código
const src = path.join(__dirname, '..', 'src');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) files.push(p); } })(src);
const patterns = [/\be\('([a-z_0-9]+)'\)/g, /\bicon: '([a-z_0-9]+)'/g, /ui\.header\('([a-z_0-9]+)'/g, /(?<![$\w])\{([a-z_]+)\}(?=[^`]*['`])/g];
const skipIconFiles = ['render'];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const rel = path.relative(src, f);
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      const key = m[1];
      if (re === patterns[3]) { if (!/log|push|unshift|`\{/.test(text.slice(Math.max(0, m.index - 60), m.index))) continue; }
      if (skipIconFiles.some(s => rel.startsWith(s)) && re !== patterns[0]) continue;
      if (re === patterns[1]) { const ls = text.lastIndexOf('\n', m.index); const le = text.indexOf('\n', m.index); if (text.slice(ls, le).includes('messageCard')) { if (!hasIcon(key)) err(`${rel}: ícone '${key}' não existe`); continue; } }
      if (!ICONS[key]) err(`${rel}: emoji '${key}' não existe em ICONS`);
    }
  }
  // nenhum emoji Unicode em textos de interface
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  if (!rel.startsWith('data') && !rel.includes('emojis.js')) {
    text.split('\n').forEach((line, n) => { if (emojiRe.test(line)) err(`${rel}:${n + 1}: emoji Unicode em texto (use emojis personalizados)`); });
  }
}

if (errors.length) { console.error(`${errors.length} problema(s):\n- ${[...new Set(errors)].join('\n- ')}`); process.exit(1); }
console.log(`Tudo certo: ${Object.keys(SPECIES).length} espécies, ${Object.keys(MOVES).length} golpes, ${Object.keys(ITEMS).length} itens, ${Object.keys(ICONS).length} emojis, ${files.length} arquivos.`);
