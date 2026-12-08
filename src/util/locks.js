'use strict';
// Trava simples por chave para evitar cliques duplos/condições de corrida (processo único).
const busy = new Map();
async function withLock(key, fn, { timeout = 30_000 } = {}) {
  while (busy.has(key)) {
    const started = busy.get(key);
    if (Date.now() - started.at > timeout) break;
    await started.promise.catch(() => {});
  }
  let release;
  const promise = new Promise(r => { release = r; });
  busy.set(key, { at: Date.now(), promise });
  try { return await fn(); } finally { busy.delete(key); release(); }
}
module.exports = { withLock };
