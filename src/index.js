'use strict';
// Primalis — RPG de criaturas para Discord (Components V2 + imagens geradas).
require('dotenv').config();
const { Client, GatewayIntentBits, Events, ActivityType, Options } = require('discord.js');
const mongoose = require('mongoose');
const router = require('./router');
const emojis = require('./util/emojis');
const spawner = require('./services/spawner');
const { runMigrations } = require('./services/migrate');
const { ensureFonts } = require('./render/canvas');

const TOKEN = process.env.DISCORD_TOKEN || process.env.TOKEN;
const MONGO = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.MONGO_URL;
if (!TOKEN) { console.error('[Primalis] Defina DISCORD_TOKEN nas variáveis de ambiente (.env).'); process.exit(1); }
if (!MONGO) { console.error('[Primalis] Defina MONGODB_URI nas variáveis de ambiente (.env).'); process.exit(1); }

let client = null;
let prefixEnabled = true;

// Cria o cliente com ou sem a intenção de conteúdo de mensagem (necessária para o p!jogar)
function createClient(withContent) {
  const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages];
  if (withContent) intents.push(GatewayIntentBits.MessageContent);
  // Caches do discord.js limitados: com a intenção de mensagens, ele guardaria 200 mensagens por canal
  // (com componentes e anexos), o que enche a memória da hospedagem em servidores movimentados.
  const c = new Client({
    intents,
    makeCache: Options.cacheWithLimits({
      ...Options.DefaultMakeCacheSettings,
      MessageManager: 10,
      ReactionManager: 0,
      ReactionUserManager: 0,
      PresenceManager: 0,
      GuildMemberManager: { maxSize: 200, keepOverLimit: m => m.id === m.client.user.id },
      UserManager: { maxSize: 500, keepOverLimit: u => u.id === u.client.user.id },
      ThreadManager: 50,
      GuildScheduledEventManager: 0,
      StageInstanceManager: 0,
      VoiceStateManager: 0
    }),
    sweepers: {
      ...Options.DefaultSweeperSettings,
      messages: { interval: 600, lifetime: 900 },
      users: { interval: 3600, filter: () => u => u.id !== u.client.user.id }
    }
  });

  c.on(Events.InteractionCreate, i => router.handle(i, c));
  c.on(Events.MessageCreate, msg => {
    router.onMessage(msg, c).catch(err => console.error('[Prefixo] onMessage:', err));
    spawner.onMessage(c, msg).catch(err => console.error('[Spawn] onMessage:', err.message));
  });

  c.once(Events.ClientReady, async () => {
    console.log(`[Primalis] Conectado como ${c.user.tag} em ${c.guilds.cache.size} servidor(es).`);
    if (!withContent) console.warn('[Primalis] p!jogar só funciona mencionando o bot (@Primalis jogar). Ative a "Message Content Intent" no Developer Portal para liberar o prefixo.');
    c.user.setActivity('Primalis • /jogar', { type: ActivityType.Playing });
    ensureFonts();
    if (process.env.AUTO_DEPLOY !== 'false') {
      try {
        const data = router.commandData();
        if (process.env.GUILD_ID) await c.application.commands.set(data, process.env.GUILD_ID);
        else await c.application.commands.set(data);
        console.log(`[Primalis] ${data.length} comandos registrados${process.env.GUILD_ID ? ' no servidor de testes' : ' globalmente'}.`);
      } catch (err) { console.error('[Primalis] Falha ao registrar comandos:', err.message); }
    }
    await emojis.sync(c);
    spawner.start(c);
  });

  // 4014 = intenção privilegiada não liberada no Developer Portal: liga sem ela
  c.on(Events.ShardDisconnect, ev => {
    console.warn(`[Discord] Desconectado (código ${ev?.code ?? '?'}${ev?.reason ? `: ${ev.reason}` : ''}).`);
    if (ev?.code === 4014 && withContent) fallback();
  });
  c.on(Events.ShardReconnecting, () => console.warn('[Discord] Reconectando...'));
  c.on(Events.ShardResume, () => console.log('[Discord] Conexão retomada.'));
  c.on(Events.ShardError, err => console.error('[Discord] Erro na conexão:', err?.message || err));
  c.on(Events.Error, err => console.error('[Discord] Erro do cliente:', err?.stack || err));
  c.on(Events.Invalidated, () => fatal('Sessão do Discord invalidada', 'o Discord encerrou a sessão do bot'));
  return c;
}

async function connect(withContent) {
  client = createClient(withContent);
  try {
    await client.login(TOKEN);
  } catch (err) {
    if (withContent && /disallowed intents|privileged intent/i.test(err.message)) return fallback();
    if (withContent && fellBack) return; // o login antigo falhou porque já trocamos de cliente
    throw err;
  }
}

let fellBack = false;
async function fallback() {
  if (fellBack) return;
  fellBack = true;
  prefixEnabled = false;
  console.warn('[Primalis] A "Message Content Intent" não está ativada no Developer Portal. Ligando sem ela.');
  await client.destroy().catch(() => {});
  await connect(false);
}

mongoose.connection.on('disconnected', () => console.warn('[Primalis] MongoDB desconectado — tentando reconectar...'));
mongoose.connection.on('reconnected', () => console.log('[Primalis] MongoDB reconectado.'));
// Comunicação com o lançador (src/launcher.js): sinal de vida e motivo de erro fatal
const report = msg => { if (process.send && process.connected) try { process.send(msg); } catch {} };
const rssMB = () => Math.round(process.memoryUsage().rss / 1048576);
setInterval(() => report({ type: 'alive', rss: rssMB() }), 20_000);

// Erro fatal: registra o motivo completo e sai para o lançador religar o bot limpo
// (continuar rodando depois de uma exceção não tratada deixa o bot num estado quebrado/"zumbi").
let dying = false;
function fatal(reason, err) {
  if (dying) return;
  dying = true;
  console.error(`[Primalis] ERRO FATAL — ${reason}:`, err?.stack || err || '');
  report({ type: 'fatal', rss: rssMB(), reason: `${reason}: ${err?.message || err || 'sem detalhes'}` });
  Promise.race([client?.destroy(), new Promise(r => setTimeout(r, 3000))])
    .catch(() => {})
    .finally(() => setTimeout(() => process.exit(1), 500));
}

process.on('unhandledRejection', err => console.error('[Primalis] Promessa rejeitada:', err));
process.on('uncaughtException', err => fatal('Exceção não tratada', err));

// Vigia da conexão com o Discord: se ficar 5 min desconectado sem conseguir voltar, reinicia o bot
const DISCORD_DOWN_MS = Number(process.env.DISCORD_DOWN_MINUTES || 5) * 60_000;
let discordDownSince = null;
setInterval(() => {
  if (!client || dying) return;
  if (client.isReady() && client.ws.status === 0) { discordDownSince = null; return; }
  discordDownSince ??= Date.now();
  if (Date.now() - discordDownSince > DISCORD_DOWN_MS) {
    fatal('Conexão com o Discord caiu e não voltou', `sem conexão há ${Math.round((Date.now() - discordDownSince) / 60000)} min (status ${client.ws.status})`);
  }
}, 30_000).unref();
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.once(sig, async () => {
    console.log('[Primalis] Encerrando...');
    await client?.destroy().catch(() => {});
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
}

// O banco pode demorar a responder logo depois de um reinício da hospedagem: tenta de novo em vez de
// encerrar o bot (encerrar fazia a hospedagem reiniciar em ciclo).
async function connectMongo() {
  for (let n = 1; ; n++) {
    try {
      await mongoose.connect(MONGO, { serverSelectionTimeoutMS: 20_000 });
      return;
    } catch (err) {
      const wait = Math.min(60, 5 * n);
      console.error(`[Primalis] MongoDB indisponível (tentativa ${n}): ${err.message}. Nova tentativa em ${wait}s.`);
      await mongoose.disconnect().catch(() => {});
      await new Promise(r => setTimeout(r, wait * 1000));
    }
  }
}

// Registro de memória no console (ajuda a ver se a hospedagem está perto do limite de RAM).
// Mede a cada 15 s e registra o pico de cada intervalo de 10 min: picos curtos (várias imagens sendo
// geradas ao mesmo tempo) não aparecem numa medição isolada.
const MEM_LIMIT_MB = Number(process.env.RAM_MB || 512);
let memPeak = 0;
setInterval(() => {
  const rss = Math.round(process.memoryUsage().rss / 1048576);
  memPeak = Math.max(memPeak, rss);
  if (rss > MEM_LIMIT_MB * 0.8) {
    console.warn(`[Primalis] Memória alta: ${rss} MB de ${MEM_LIMIT_MB} MB. Limpando caches de imagem.`);
    require('./render/sprites').clearAllArt();
    if (global.gc) global.gc();
  }
}, 15_000).unref();
setInterval(() => {
  const rss = Math.round(process.memoryUsage().rss / 1048576);
  console.log(`[Primalis] Memória: ${rss} MB (pico ${Math.max(memPeak, rss)} MB)`);
  memPeak = 0;
}, 10 * 60_000).unref();

(async () => {
  mongoose.set('strictQuery', true);
  await connectMongo();
  console.log('[Primalis] MongoDB conectado.');
  await runMigrations();
  await connect(prefixEnabled);
})().catch(err => fatal('Falha ao iniciar', err));
