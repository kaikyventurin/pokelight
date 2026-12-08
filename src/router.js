'use strict';
// Roteador de interações: comandos, autocomplete, botões, menus e modais.
// IDs de componentes seguem o formato  namespace:ação:dono:args...  (dono 0 = qualquer pessoa).
const { MessageFlags } = require('discord.js');
const modules = require('./modules');
const play = require('./modules/play');
const ui = require('./util/v2');
const { UserError } = require('./util/errors');
const { withLock } = require('./util/locks');

const commands = new Map();
const byNs = new Map();
for (const m of modules) {
  if (byNs.has(m.ns)) throw new Error(`Namespace duplicado: ${m.ns}`);
  byNs.set(m.ns, m);
  for (const c of m.commands || []) {
    if (commands.has(c.data.name)) throw new Error(`Comando duplicado: ${c.data.name}`);
    commands.set(c.data.name, c);
  }
}
// comandos só funcionam dentro de servidores (contexto 0 = Guild)
const commandData = () => [...commands.values()].map(c => (c.data.setContexts ? c.data.setContexts(0) : c.data).toJSON());

async function handleError(i, err) {
  const known = err instanceof UserError;
  if (!known) console.error(`[Erro] ${i.customId || i.commandName}:`, err);
  const title = known ? err.title : 'Algo deu errado';
  // o código ajuda a descobrir o que houve (aparece também no console do bot)
  const code = known ? '' : `\n-# Código: ${String(err?.code || err?.name || 'erro').slice(0, 60)}${err?.message ? ` • ${String(err.message).slice(0, 120)}` : ''}`;
  const message = known ? err.message : `Ocorreu um erro inesperado. Tente de novo em instantes.${code}`;
  const icon = known ? err.icon : 'alerta';
  try {
    // resposta adiada pública de comando: troca o "pensando..." por um aviso só para o jogador
    if (i.isChatInputCommand?.() && i.deferred && !i.ephemeral) {
      await i.deleteReply().catch(() => {});
      return await i.followUp(ui.errorView(title, message, icon));
    }
    if (i.isChatInputCommand?.() && i.deferred) return await i.editReply({ components: ui.errorView(title, message, icon).components, flags: ui.V2 });
    await ui.sendError(i, title, message, icon);
  } catch { /* interação expirada */ }
}

async function onCommand(i, client) {
  const cmd = commands.get(i.commandName);
  if (!cmd) return;
  if (!cmd.noDefer) await i.deferReply({ flags: cmd.ephemeral ? MessageFlags.Ephemeral : undefined });
  await withLock(`${i.guildId}:${i.user.id}`, () => cmd.run(i, client));
}

async function onComponent(i, client) {
  const [ns, action, uid, ...args] = i.customId.split(':');
  const mod = byNs.get(ns);
  if (!mod) return;
  if (uid && uid !== '0' && uid !== i.user.id) {
    return i.reply(ui.errorView('Este painel não é seu', 'Esses botões pertencem a outro jogador. Use **/jogar** para abrir o seu.', 'cadeado'));
  }
  if (!i.deferred && !i.replied) {
    if (i.isModalSubmit()) { if (i.isFromMessage()) await i.deferUpdate(); else await i.deferReply({ flags: MessageFlags.Ephemeral }); }
    else if (!mod.noDefer?.has(action)) await i.deferUpdate();
  }
  await withLock(`${i.guildId}:${i.user.id}`, () => mod.component(i, { action, uid, args }, client));
}

// p!jogar, p!perfil e p!ping (ou @Primalis jogar): roda o mesmo fluxo do comando de barra a partir de uma mensagem
async function onMessage(msg, client) {
  if (msg.author.bot || !msg.inGuild()) return;
  const name = play.parse(msg, client);
  if (!name) return;
  const cmd = commands.get(name);
  const i = play.messageContext(msg, name);
  try {
    await i.deferReply();
    await withLock(`${i.guildId}:${i.user.id}`, () => cmd.run(i, client));
  } catch (err) {
    await handleError(i, err);
  }
}

async function handle(i, client) {
  try {
    if (!i.inGuild()) {
      if (i.isRepliable()) await i.reply(ui.errorView('Use em um servidor', 'Primalis funciona dentro dos servidores do Discord.', 'mundo'));
      return;
    }
    if (i.isAutocomplete()) {
      const cmd = commands.get(i.commandName);
      try { await cmd?.autocomplete?.(i); } catch { await i.respond([]).catch(() => {}); }
      return;
    }
    if (i.isChatInputCommand()) return await onCommand(i, client);
    if (i.isMessageComponent() || i.isModalSubmit()) return await onComponent(i, client);
  } catch (err) {
    await handleError(i, err);
  }
}

module.exports = { handle, onMessage, commands, byNs, commandData };
