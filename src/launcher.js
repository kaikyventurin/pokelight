'use strict';
// Lançador do bot (o que a hospedagem executa). Roda o bot num processo filho para:
// - registrar no log da hospedagem POR QUE ele caiu (erro, falta de memória, falha nativa, travamento);
// - religar em poucos segundos, sem depender da hospedagem;
// - detectar o bot travado (sem sinal de vida) e reiniciá-lo à força;
// - limitar a memória do Node (a coleta de lixo age antes de chegar perto do limite do plano) e reduzir a
//   fragmentação de memória das bibliotecas nativas (MALLOC_ARENA_MAX).
const { fork } = require('node:child_process');
const path = require('node:path');

const HEAP_MB = Number(process.env.HEAP_MB || 256);
const RAM_MB = Number(process.env.RAM_MB || 512);
const HANG_MS = Number(process.env.HANG_SECONDS || 120) * 1000; // sem sinal de vida por esse tempo = travado

let child = null;
let stopping = false;
let quickCrashes = 0;
let restarts = 0;
let state = null; // informações do bot em execução

const ts = () => new Date().toLocaleString('pt-BR', { timeZone: process.env.TZ || 'America/Sao_Paulo' });
const log = msg => console.error(`[Lançador ${ts()}] ${msg}`);

// Explica em português o motivo da saída do bot
function explain(code, signal, s) {
  if (s.killedForHang) return `o bot TRAVOU (ficou ${Math.round(HANG_MS / 1000)} s sem responder) e foi reiniciado à força.`;
  if (s.fatal) return `erro fatal no bot — ${s.fatal}`;
  if (signal === 'SIGKILL') {
    return `o processo foi morto à força (SIGKILL). Quase sempre é a hospedagem matando por passar do limite de RAM ` +
      `(${RAM_MB} MB). Último uso registrado: ${s.rss ?? '?'} MB.`;
  }
  if (signal === 'SIGSEGV' || signal === 'SIGBUS') return `falha nativa (${signal}) — erro de memória numa biblioteca nativa (provavelmente a geração de imagens).`;
  if (signal === 'SIGABRT' || code === 134) return `o Node abortou (${signal ?? 'código 134'}) — geralmente "JavaScript heap out of memory" (memória do Node acima de ${HEAP_MB} MB). Veja as linhas acima.`;
  if (signal) return `encerrado pelo sinal ${signal}.`;
  if (code === 0) return 'o bot encerrou sozinho sem erro (código 0).';
  return `o bot saiu com código ${code}. Veja o erro nas linhas acima.`;
}

function start() {
  const startedAt = Date.now();
  state = { startedAt, lastBeat: Date.now(), rss: null, fatal: null, killedForHang: false };
  const s = state;
  try {
    child = fork(path.join(__dirname, 'index.js'), process.argv.slice(2), {
      execArgv: [`--max-old-space-size=${HEAP_MB}`, ...process.execArgv],
      env: { ...process.env, MALLOC_ARENA_MAX: process.env.MALLOC_ARENA_MAX || '2', PRIMALIS_LAUNCHER: '1' },
      stdio: 'inherit'
    });
  } catch (err) {
    log(`Não consegui iniciar o bot: ${err.stack || err}. Tentando de novo em 10 s.`);
    return setTimeout(start, 10_000);
  }

  child.on('message', m => {
    if (!m || typeof m !== 'object') return;
    s.lastBeat = Date.now();
    if (m.rss) s.rss = m.rss;
    if (m.type === 'fatal') s.fatal = m.reason;
  });
  child.on('error', err => log(`Erro no processo do bot: ${err.message}`));
  child.on('exit', (code, signal) => {
    child = null;
    if (stopping) return process.exit(0);
    restarts++;
    const upMin = Math.round((Date.now() - startedAt) / 60000);
    // quedas seguidas logo ao ligar: espera mais entre as tentativas
    quickCrashes = Date.now() - startedAt < 60_000 ? quickCrashes + 1 : 0;
    const wait = Math.min(60_000, 3000 * 2 ** Math.min(quickCrashes, 4));
    log('==================== QUEDA DO BOT ====================');
    log(`Motivo: ${explain(code, signal, s)}`);
    log(`Código ${code ?? '—'}, sinal ${signal ?? '—'}, ficou ligado ${upMin} min, queda nº ${restarts} desde o início.`);
    log(`Reiniciando em ${Math.round(wait / 1000)} s...`);
    log('======================================================');
    setTimeout(start, wait);
  });
}

// Vigia: se o bot parar de mandar sinal de vida, está travado (loop infinito, conexão presa...)
setInterval(() => {
  if (!child || !state || state.killedForHang) return;
  if (Date.now() - state.lastBeat > HANG_MS) {
    state.killedForHang = true;
    log(`O bot não responde há ${Math.round((Date.now() - state.lastBeat) / 1000)} s. Forçando reinício...`);
    child.kill('SIGKILL');
  }
}, 15_000);

// O lançador nunca pode cair: só registra
process.on('uncaughtException', err => log(`Erro no lançador (ignorado): ${err.stack || err}`));
process.on('unhandledRejection', err => log(`Promessa rejeitada no lançador (ignorada): ${err?.stack || err}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    log(`Recebi ${sig} da hospedagem — desligando o bot.`);
    stopping = true;
    if (child) child.kill(sig); else process.exit(0);
    // se o bot não encerrar sozinho, sai mesmo assim
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}

start();
