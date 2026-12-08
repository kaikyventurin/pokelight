'use strict';
// Baixa os sprites base (Twemoji, licença CC-BY 4.0) usados como arte padrão das espécies e ícones.
// Uso: node scripts/fetch-sprites.js  — os arquivos ficam em assets/sprites e vão junto no deploy.
const fs = require('node:fs');
const path = require('node:path');
const { SPECIES } = require('../src/data/species');
const { TYPES } = require('../src/data/types');
const { ITEMS } = require('../src/data/items');
const { emojiCode } = require('../src/render/sprites');

const dir = path.join(__dirname, '..', 'assets', 'sprites');
fs.mkdirSync(dir, { recursive: true });
const emojis = new Set([
  ...Object.values(SPECIES).map(s => s.emoji),
  ...Object.values(TYPES).map(t => t.emoji),
  ...Object.values(ITEMS).map(i => i.emoji),
  '🥚', '✨', '💤', '❤️', '⭐', '🏆', '🪙'
]);

(async () => {
  let ok = 0, fail = 0;
  for (const e of emojis) {
    const code = emojiCode(e);
    const file = path.join(dir, `${code}.svg`);
    if (fs.existsSync(file)) { ok++; continue; }
    const res = await fetch(`https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/${code}.svg`);
    if (!res.ok) { console.warn('Falhou', e, code, res.status); fail++; continue; }
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    ok++;
  }
  console.log(`Sprites prontos: ${ok} | falhas: ${fail}`);
})();
