'use strict';
// Memória do container inteiro (lançador + bot + bibliotecas nativas), como a hospedagem enxerga.
// Lê o cgroup do Linux (v2 ou v1). Fora de um container (Windows, testes), devolve null.
const fs = require('node:fs');

const read = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return null; } };
const statValue = (txt, key) => {
  const m = txt && txt.match(new RegExp(`^${key} (\\d+)$`, 'm'));
  return m ? Number(m[1]) : 0;
};

const MB = 1048576;
const V2 = '/sys/fs/cgroup/';
const V1 = '/sys/fs/cgroup/memory/';

// Uso em MB, sem o cache de arquivos inativo (que o sistema libera sozinho quando precisa)
function containerMB() {
  let used = read(V2 + 'memory.current');
  if (used !== null) return Math.round((Number(used) - statValue(read(V2 + 'memory.stat'), 'inactive_file')) / MB);
  used = read(V1 + 'memory.usage_in_bytes');
  if (used !== null) return Math.round((Number(used) - statValue(read(V1 + 'memory.stat'), 'total_inactive_file')) / MB);
  return null;
}

// Limite de RAM do container em MB (o menor entre o do cgroup e o RAM_MB configurado)
function limitMB() {
  const conf = Number(process.env.RAM_MB || 512);
  const raw = read(V2 + 'memory.max') ?? read(V1 + 'memory.limit_in_bytes');
  const cg = raw && raw !== 'max' ? Math.round(Number(raw) / MB) : Infinity;
  return Math.min(conf, cg > 0 && cg < 1e7 ? cg : Infinity);
}

module.exports = { containerMB, limitMB };
