'use strict';
// Botões de batalha (selvagem, treinadores, arenas, liga e PvP) — a lógica fica em services/battles.
const battles = require('../services/battles');

async function component(i, { action, args }, client) {
  const [battleId, sub, arg] = args;
  switch (action) {
    case 'act': return battles.act(i, battleId, sub, arg, client);
    case 'pact': return battles.pvpAct(i, battleId, sub, arg, client);
    case 'pvp': return battles.pvpMenu(i, args[0], client);
    case 'pvpff': return battles.pvpForfeit(i, args[0], client);
  }
}

module.exports = { ns: 'b', commands: [], component };
