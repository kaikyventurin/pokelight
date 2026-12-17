'use strict';
// Lançador do bot (o que a hospedagem executa). Roda o bot num processo filho para:
// - registrar no log da hospedagem POR QUE ele caiu (erro, falta de memória, falha nativa, travamento);
// - religar em poucos segundos, sem depender da hospedagem;
// - detectar o bot travado (sem sinal de vida) e reiniciá-lo à força;
// - vigiar a memória do container inteiro: pede limpeza quando sobe e reinicia o bot de forma controlada
//   antes que a hospedagem derrube tudo (quando a hospedagem derruba, nada fica para religar o bot);
// - guardar uma "caixa-preta" (.runtime/estado.json): se o container inteiro for encerrado de fora, na
//   volta o lançador conta no log como a execução anterior terminou.
const { fork } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { containerMB, limitMB } = require('./util/memory');

const HEAP_MB = Number(process.env.HEAP_MB || 224);
const HANG_MS = Number(process.env.HANG_SECONDS || 120) * 1000; // sem sinal de vida por esse tempo = travado
const LIMIT = limitMB();
const TRIM_AT = LIMIT * 0.75; // pede ao bot para limpar caches
const RESTART_AT = LIMIT * 0.9; // reinicia o bot antes de a hospedagem matar o container

const BOX_DIR = path.join(__dirname, '..', '.runtime');
const BOX = path.join(BOX_DIR, 'estado.json');

let child = null;
let stopping = false;
let quickCrashes = 0;
let restarts = 0;
let state = null; // informações do bot em execução
let peak = 0; // pico de memória do container desde o último registro
const bootAt = Date.now();

const fmt = d => new Date(d).toLocaleString('pt-BR', { timeZone: process.env.TZ || 'America/Sao_Paulo' });
const log = msg => console.error(`[Lançador ${fmt(Date.now())}] ${msg}`);
const usedMB = () => containerMB() ?? (state?.rss || 0) + Math.round(process.memoryUsage().rss / 1048576);

// ── Caixa-preta ──
function writeBox(extra = {}) {
  try {
    fs.mkdirSync(BOX_DIR, { recursive: true });
    fs.writeFileSync(BOX, JSON.stringify({
      at: Date.now(), bootAt, mem: usedMB(), peak, limit: LIMIT, botRss: state?.rss ?? null,
      restarts, clean: false, ...extra
    }));
  } catch {}
}

function readBoxOnBoot() {
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(BOX, 'utf8')); } catch { return; }
  const up = Math.round((prev.at - prev.bootAt) / 60000);
  const mem = `memória do container ${prev.mem} MB de ${prev.limit} MB (pico ${Math.max(prev.peak, prev.mem)} MB)`;
  log('================ COMO A EXECUÇÃO ANTERIOR TERMINOU ================');
  if (prev.clean) {
    log(`Foi desligada pela hospedagem (${prev.reason || 'pedido de parada'}) às ${fmt(prev.at)}, depois de ${up} min ligada.`);
    log(`Último registro: ${mem}. Se você não reiniciou o bot pelo painel, a hospedagem é que reiniciou.`);
  } else {
    log(`Parou SEM AVISO por volta de ${fmt(prev.at)}, depois de ${up} min ligada, com ${prev.restarts} reinício(s) do bot nesse período.`);
    log(`O container inteiro foi encerrado de fora: nenhum erro do bot causou isso. Último registro: ${mem}.`);
    if (Math.max(prev.peak, prev.mem) >= prev.limit * 0.85) log('Causa provável: LIMITE DE RAM do plano. A hospedagem encerra o container quando passa do limite.');
    else log('Causa provável: reinício ou manutenção da hospedagem (a memória estava normal).');
  }
  log('===================================================================');
}

// Explica em português o motivo da saída do bot
function explain(code, signal, s) {
  if (s.reason) return s.reason;
  if (s.fatal) return `erro fatal no bot — ${s.fatal}`;
  if (signal === 'SIGKILL') {
    return `o processo foi morto à força (SIGKILL). Quase sempre é falta de memória (limite ${LIMIT} MB). ` +
      `Último uso do bot: ${s.rss ?? '?'} MB, do container: ${usedMB()} MB.`;
  }
  if (signal === 'SIGSEGV' || signal === 'SIGBUS') return `falha nativa (${signal}) — erro de memória numa biblioteca nativa (provavelmente a geração de imagens).`;
  if (signal === 'SIGABRT' || code === 134) return `o Node abortou (${signal ?? 'código 134'}) — geralmente "JavaScript heap out of memory" (memória do Node acima de ${HEAP_MB} MB). Veja as linhas acima.`;
  if (signal) return `encerrado pelo sinal ${signal}.`;
  if (code === 0) return 'o bot encerrou sozinho sem erro (código 0).';
  return `o bot saiu com código ${code}. Veja o erro nas linhas acima.`;
}

function start() {
  const startedAt = Date.now();
  state = { startedAt, lastBeat: Date.now(), rss: null, fatal: null, reason: null, trimmedAt: 0 };
  const s = state;
  try {
    child = fork(path.join(__dirname, 'index.js'), process.argv.slice(2), {
      execArgv: [`--max-old-space-size=${HEAP_MB}`, '--expose-gc', ...process.execArgv],
      env: { ...process.env, MALLOC_ARENA_MAX: process.env.MALLOC_ARENA_MAX || '2', PRIMALIS_LAUNCHER: '1' },
      stdio: 'inherit'
    });
  } catch (err) {
    log(`Não consegui iniciar o bot: ${err.stack || err}. Tentando de novo em 10 s.`);
    return setTimeout(start, 10_000);
  }
  const me = child;

  me.on('message', m => {
    if (!m || typeof m !== 'object') return;
    s.lastBeat = Date.now();
    if (m.rss) s.rss = m.rss;
    if (m.type === 'fatal') s.fatal = m.reason;
  });
  me.on('error', err => log(`Erro no processo do bot: ${err.message}`));
  me.on('exit', (code, signal) => {
    if (child === me) child = null;
    if (stopping) return;
    restarts++;
    const upMin = Math.round((Date.now() - startedAt) / 60000);
    // quedas seguidas logo ao ligar: espera mais entre as tentativas
    quickCrashes = Date.now() - startedAt < 60_000 ? quickCrashes + 1 : 0;
    const wait = s.reason ? 2000 : Math.min(60_000, 3000 * 2 ** Math.min(quickCrashes, 4));
    log('==================== QUEDA DO BOT ====================');
    log(`Motivo: ${explain(code, signal, s)}`);
    log(`Código ${code ?? '—'}, sinal ${signal ?? '—'}, ficou ligado ${upMin} min, queda nº ${restarts} desde o início.`);
    log(`Reiniciando em ${Math.round(wait / 1000)} s...`);
    log('======================================================');
    writeBox();
    setTimeout(start, wait);
  });
}

// Reinício controlado: SIGTERM (o bot fecha a conexão e o banco) e, se não sair, SIGKILL
function restartChild(reason) {
  if (!child || state.reason) return;
  state.reason = reason;
  log(reason);
  const c = child;
  c.kill('SIGTERM');
  setTimeout(() => { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); }, 10_000).unref();
}

// Vigia: travamento e memória
setInterval(() => {
  if (!child || !state) return;
  if (Date.now() - state.lastBeat > HANG_MS) {
    return restartChild(`O bot TRAVOU (${Math.round((Date.now() - state.lastBeat) / 1000)} s sem responder) e foi reiniciado.`);
  }
  const mem = usedMB();
  peak = Math.max(peak, mem);
  // (logo depois de ligar não reinicia por memória: evita reinícios em ciclo)
  if (mem >= RESTART_AT && Date.now() - state.startedAt > 3 * 60_000) {
    restartChild(`Memória em ${mem} MB de ${LIMIT} MB: reiniciando o bot agora, antes que a hospedagem derrube o container.`);
  } else if (mem >= TRIM_AT && Date.now() - state.trimmedAt > 60_000) {
    state.trimmedAt = Date.now();
    log(`Memória alta (${mem} MB de ${LIMIT} MB): pedindo ao bot para liberar caches.`);
    if (child.connected) child.send({ type: 'trim' });
  }
}, 5_000);

// Registro periódico na caixa-preta e no log
setInterval(() => writeBox(), 20_000);
setInterval(() => {
  const mem = usedMB();
  log(`Memória do container: ${mem} MB de ${LIMIT} MB (pico ${Math.max(peak, mem)} MB nos últimos 10 min). Bot: ${state?.rss ?? '?'} MB.`);
  peak = 0;
}, 10 * 60_000);

// O lançador nunca pode cair: só registra
process.on('uncaughtException', err => log(`Erro no lançador (ignorado): ${err.stack || err}`));
process.on('unhandledRejection', err => log(`Promessa rejeitada no lançador (ignorada): ${err?.stack || err}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (stopping) return;
    log(`Recebi ${sig} da hospedagem — desligando o bot.`);
    stopping = true;
    writeBox({ clean: true, reason: sig });
    const done = () => process.exit(0);
    if (child) { child.once('exit', done); child.kill(sig); } else done();
    // se o bot não encerrar sozinho, sai mesmo assim
    setTimeout(done, 8_000).unref();
  });
}

log(`Lançador iniciado. Limite de memória: ${LIMIT} MB (limpeza em ${Math.round(TRIM_AT)} MB, reinício controlado em ${Math.round(RESTART_AT)} MB).`);
readBoxOnBoot();
writeBox();
start();
