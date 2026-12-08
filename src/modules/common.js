'use strict';
// Peças de interface reutilizadas pelos módulos.
const { PermissionFlagsBits } = require('discord.js');
const { SPECIES } = require('../data/species');
const { STATUS } = require('../data/items');
const ui = require('../util/v2');
const { e, typeE } = require('../util/emojis');
const { fmt } = require('../util/format');
const creatures = require('../services/creatures');
const { isSleeping } = require('../engine/care');

const menuBtn = uid => ui.btn(`m:home:${uid}`, 'Menu', { icon: 'home' });

function creatureLabel(c) {
  if (c.isEgg) return { label: 'Ovo', description: 'Ainda chocando...', icon: 'ovo' };
  const sp = SPECIES[c.speciesId];
  const st = creatures.statsOf(c);
  const flags = [c.shiny ? 'Brilhante' : null, c.status ? STATUS[c.status].name : null, c.hp <= 0 ? 'Desmaiado' : null, isSleeping(c.care) ? 'Dormindo' : null].filter(Boolean);
  return {
    label: `${c.nickname ? `${c.nickname} (${sp.name})` : sp.name} • Nv. ${c.level}`,
    description: `PV ${c.hp}/${st.hp} • Fome ${c.care?.hunger ?? 0}% • Energia ${c.care?.energy ?? 0}%${flags.length ? ` • ${flags.join(', ')}` : ''}`,
    icon: `t_${sp.types[0]}`
  };
}

function creatureOptions(list, { filter, current } = {}) {
  return list.filter(c => !filter || filter(c)).slice(0, 25).map(c => ({ ...creatureLabel(c), value: String(c._id), default: current && String(c._id) === String(current) }));
}

function line(c) {
  if (c.isEgg) return `${e('ovo')} **Ovo** — choca <t:${Math.floor(new Date(c.hatchAt).getTime() / 1000)}:R>`;
  const sp = SPECIES[c.speciesId];
  const st = creatures.statsOf(c);
  return `${typeE(sp.types[0])} **${c.nickname || sp.name}**${c.nickname ? ` (${sp.name})` : ''} • Nv. ${c.level} • ${c.hp}/${st.hp} PV${c.shiny ? ` ${e('brilho')}` : ''}${c.favorite ? ` ${e('xp')}` : ''}`;
}

function trainerSummary(t) {
  const lv = require('../services/journey').level(t);
  return `${e('nivel')} Nível **${lv.level}**  •  ${e('moedas')} **${fmt(t.money)}** moedas  •  ${e('insignia')} **${t.badges.length}/8** insígnias  •  ${e('codex')} **${t.codex.caught.length}/${Object.keys(SPECIES).length}** no Códex`;
}

// Tela com seletor de usuário (desafiar, trocar, ver treinador)
function userPicker(i, { icon, title, sub, info, customId, placeholder = 'Escolha um treinador' }) {
  return ui.send(i, ui.view(ui.container(
    ui.header(icon, title, sub),
    info ? ui.text(info) : null,
    ui.userSelect(customId, placeholder),
    ui.row(menuBtn(i.user.id))
  )));
}

// Usuário escolhido num seletor de usuário
async function pickedUser(i, client) {
  const id = i.values?.[0];
  if (!id) return null;
  return i.users?.get(id) || client.users.fetch(id).catch(() => null);
}

function isAdmin(member, cfg) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  return !!cfg?.adminRoleId && member.roles?.cache?.has(cfg.adminRoleId);
}

module.exports = { menuBtn, creatureLabel, creatureOptions, line, trainerSummary, isAdmin, userPicker, pickedUser };
