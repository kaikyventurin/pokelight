'use strict';
// Registra os comandos de barra manualmente: `npm run deploy` (o bot também registra sozinho ao ligar).
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { commandData } = require('./router');

const TOKEN = process.env.DISCORD_TOKEN || process.env.TOKEN;
if (!TOKEN) { console.error('Defina DISCORD_TOKEN no .env'); process.exit(1); }

const data = commandData();
const rest = new REST().setToken(TOKEN);

(async () => {
  const app = await rest.get(Routes.currentApplication());
  const route = process.env.GUILD_ID ? Routes.applicationGuildCommands(app.id, process.env.GUILD_ID) : Routes.applicationCommands(app.id);
  await rest.put(route, { body: data });
  console.log(`${data.length} comandos registrados ${process.env.GUILD_ID ? `no servidor ${process.env.GUILD_ID}` : 'globalmente'}.`);
})().catch(err => { console.error(err); process.exit(1); });
