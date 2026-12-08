'use strict';
// /jogar e p!jogar — a porta de entrada do jogo. Sem conta, abre a escolha do primal
// inicial; com conta, abre a central do treinador, de onde saem todos os sistemas.
// Também traduz os comandos de prefixo (p!jogar, p!perfil, p!ping) para o mesmo fluxo dos comandos de barra.
const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const trainers = require('../services/trainers');
const start = require('./start');
const menu = require('./menu');

const PREFIX = 'p!';
// apelido no prefixo -> comando de barra
const NAMES = { jogar: 'jogar', j: 'jogar', perfil: 'perfil', ping: 'ping' };

async function play(i) {
  const t = await trainers.get(i.guildId, i.user.id);
  return t ? menu.home(i) : start.welcome(i);
}

const commands = [{
  data: new SlashCommandBuilder().setName('jogar').setDescription('Abra Primalis: comece sua jornada ou acesse todos os sistemas do jogo.'),
  run: play
}];

// Lê "p!jogar", "p!perfil @alguém", "p!ping" ou "@Primalis jogar". Devolve o nome do comando ou null.
function parse(msg, client) {
  const content = (msg.content || '').trim();
  let rest = null;
  if (content.toLowerCase().startsWith(PREFIX)) rest = content.slice(PREFIX.length);
  else {
    const m = content.match(/^<@!?(\d+)>\s*/);
    if (m && m[1] === client.user.id) rest = content.slice(m[0].length);
  }
  if (rest == null) return null;
  const name = rest.trim().split(/\s+/)[0]?.toLowerCase();
  return NAMES[name] || null;
}

// Mensagens não aceitam a flag de efêmero nem a lista de anexos a manter na criação
function forMessage(payload, { create = false } = {}) {
  const out = { ...payload };
  if (out.flags) out.flags = out.flags & ~MessageFlags.Ephemeral;
  if (create) delete out.attachments;
  return out;
}

// Adapta uma mensagem para a mesma interface que os módulos usam com interações:
// a primeira resposta vira uma resposta à mensagem, e as seguintes editam essa resposta.
function messageContext(msg, commandName = 'jogar') {
  let reply = null;
  // primeira pessoa mencionada que não seja o próprio bot (p!perfil @alguém)
  const mentioned = () => [...(msg.mentions?.users?.values?.() || [])].find(u => u.id !== msg.client?.user?.id) || null;
  const ctx = {
    fromMessage: true,
    commandName,
    id: msg.id,
    createdTimestamp: msg.createdTimestamp,
    options: { getUser: () => mentioned(), getString: () => null },
    client: msg.client,
    guildId: msg.guildId,
    guild: msg.guild,
    channelId: msg.channelId,
    channel: msg.channel,
    user: msg.author,
    member: msg.member,
    deferred: false,
    replied: false,
    ephemeral: false,
    inGuild: () => msg.inGuild(),
    isRepliable: () => true,
    isChatInputCommand: () => false,
    isMessageComponent: () => false,
    isModalSubmit: () => false,
    isAutocomplete: () => false,
    async deferReply() { ctx.deferred = true; await msg.channel.sendTyping().catch(() => {}); },
    async reply(payload) { ctx.replied = true; reply = await msg.reply(forMessage(payload, { create: true })); return reply; },
    async editReply(payload) {
      if (reply) return reply.edit(forMessage(payload));
      return ctx.reply(payload);
    },
    async followUp(payload) {
      if (!reply) return ctx.reply(payload);
      return msg.channel.send(forMessage(payload, { create: true }));
    },
    async deleteReply() { if (reply) await reply.delete().catch(() => {}); reply = null; }
  };
  return ctx;
}

module.exports = { ns: 'play', commands, play, parse, messageContext };
