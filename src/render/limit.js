'use strict';
// Limita quantas imagens são geradas ao mesmo tempo. Cada imagem usa memória nativa (fora do limite do
// Node) enquanto é desenhada e codificada; muitas juntas faziam o container passar do limite de RAM e a
// hospedagem derrubar o bot sem deixar erro. As outras esperam na fila (é rápido: poucos milissegundos).
const { AsyncLocalStorage } = require('node:async_hooks');

const MAX = Math.max(1, Number(process.env.RENDER_CONCURRENCY || 2));
const inside = new AsyncLocalStorage();
let running = 0;
const queue = [];

function acquire() {
  if (running < MAX) { running++; return Promise.resolve(); }
  return new Promise(r => queue.push(r));
}
function release() {
  const next = queue.shift();
  if (next) next(); else running--;
}

async function run(fn, self, args) {
  // uma imagem que desenha outra (ex.: perfil que usa a arte do primal) não entra na fila de novo
  if (inside.getStore()) return fn.apply(self, args);
  await acquire();
  try { return await inside.run(true, () => fn.apply(self, args)); } finally { release(); }
}

// Envolve as funções assíncronas exportadas por um módulo de desenho
function limited(exports) {
  for (const [k, fn] of Object.entries(exports)) {
    if (typeof fn === 'function' && fn.constructor.name === 'AsyncFunction') {
      exports[k] = function (...args) { return run(fn, this, args); };
    }
  }
  return exports;
}

module.exports = { limited };
