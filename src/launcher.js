'use strict';
// Lançador do bot (o que a hospedagem executa). Roda o bot num processo filho para:
// - registrar por que ele caiu (código de saída ou sinal, como SIGSEGV de uma falha nativa ou SIGKILL);
// - religar em poucos segundos, sem esperar a hospedagem;
// - limitar a memória do Node (a coleta de lixo age antes de chegar perto do limite do plano) e reduzir a
//   fragmentação de memória das bibliotecas nativas (MALLOC_ARENA_MAX).
const { fork } = require('node:child_process');
const path = require('node:path');

const HEAP_MB = Number(process.env.HEAP_MB || 256);
let child = null;
let stopping = false;
let quickCrashes = 0;

function start() {
  const startedAt = Date.now();
  child = fork(path.join(__dirname, 'index.js'), process.argv.slice(2), {
    execArgv: [`--max-old-space-size=${HEAP_MB}`, ...process.execArgv],
    env: { ...process.env, MALLOC_ARENA_MAX: process.env.MALLOC_ARENA_MAX || '2', PRIMALIS_LAUNCHER: '1' },
    stdio: 'inherit'
  });
  child.on('exit', (code, signal) => {
    child = null;
    if (stopping) return process.exit(0);
    const upMin = Math.round((Date.now() - startedAt) / 60000);
    console.error(`[Lançador] O bot parou (código ${code ?? '—'}, sinal ${signal ?? '—'}) depois de ${upMin} min. Religando...`);
    // quedas seguidas logo ao ligar: espera mais entre as tentativas
    quickCrashes = Date.now() - startedAt < 60_000 ? quickCrashes + 1 : 0;
    setTimeout(start, Math.min(60_000, 3000 * 2 ** Math.min(quickCrashes, 4)));
  });
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    stopping = true;
    if (child) child.kill(sig); else process.exit(0);
    // se o bot não encerrar sozinho, sai mesmo assim
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}

start();
