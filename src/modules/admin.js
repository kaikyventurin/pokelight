'use strict';
// /painel — configuração do servidor: aparições, logs, economia, módulos, PvP, artes e ferramentas.
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const Trainer = require('../models/Trainer');
const Creature = require('../models/Creature');
const { SPECIES, ORDER, findSpecies } = require('../data/species');
const { ITEMS } = require('../data/items');
const { ZONES, ZONE } = require('../data/world');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt, clampInt } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, saveConfig } = require('../services/guilds');
const trainers = require('../services/trainers');
const spawner = require('../services/spawner');
const { log, CATEGORIES } = require('../services/logger');
const { clearArtCache } = require('../render/sprites');
const { isAdmin } = require('./common');

const MODULES = {
  explore: 'Exploração', expedition: 'Expedições', care: 'Cuidados', arena: 'Ginásios', league: 'Liga',
  pvp: 'Batalhas PvP', trade: 'Trocas', breeding: 'Criadouro', shop: 'Loja e Mercador', tower: 'Torre Primal'
};
const MODULE_INFO = {
  explore: ['explorar', 'Selvagens, treinadores, itens e moedas nas zonas'], expedition: ['acampamento', 'Caçadas com resultado imediato'],
  care: ['coracao', 'Fome, energia, carinho, banho e treino'], arena: ['arena', 'Os 8 líderes e as insígnias'], league: ['liga', 'Elites e Campeão'],
  pvp: ['batalha', 'Desafios entre jogadores'], trade: ['troca', 'Trocas de primais e moedas'], breeding: ['ovo', 'Ovos e genes herdados'],
  shop: ['loja', 'Loja, venda e Mercador Viajante'], tower: ['castelo', 'Andares com recompensas de recorde']
};
const SECTIONS = [
  ['geral', 'Visão geral', 'config'], ['spawn', 'Aparições', 'mapa'], ['logs', 'Registros (logs)', 'logs'],
  ['eco', 'Economia e tempos', 'moedas'], ['mods', 'Módulos', 'ligado'], ['pvp', 'Batalhas PvP', 'batalha'],
  ['art', 'Artes das espécies', 'imagem'], ['tools', 'Ferramentas', 'ferramentas']
];
const onOff = v => (v ? `${e('ligado')} ligado` : `${e('desligado')} desligado`);

async function guard(i) {
  const cfg = await getConfig(i.guildId);
  if (!isAdmin(i.member, cfg)) throw new UserError('Só administradores (Gerenciar Servidor ou cargo de admin do bot) podem usar o painel.', { icon: 'cadeado' });
  return cfg;
}

function nav(uid, current) {
  return ui.select(`adm:sec:${uid}`, 'Seção do painel', SECTIONS.map(([id, label, icon]) => ({ label, value: id, icon, default: id === current })));
}

async function show(i, section = 'geral', notice) {
  const cfg = await guard(i);
  const uid = i.user.id;
  const sec = SECTIONS.find(s => s[0] === section) || SECTIONS[0];
  const body = [ui.hero(sec[2], `Painel — ${sec[1]}`, 'Configuração do Primalis neste servidor'), notice ? ui.text(notice) : null, ui.sep()];
  switch (section) {
    case 'geral': {
      const [players, total] = await Promise.all([Trainer.countDocuments({ guildId: i.guildId }), Creature.countDocuments({ guildId: i.guildId })]);
      const on = Object.keys(MODULES).filter(k => cfg.modules[k] !== false).length;
      body.push(ui.title('grafico', 'Números do servidor'));
      body.push(ui.fields([
        ['grupo', 'Treinadores', fmt(players)],
        ['pata', 'Primais', fmt(total)],
        ['mapa', 'Aparições', `${fmt(cfg.stats.spawns)} • ${cfg.spawn.channels.length} canal(is) • ${cfg.spawn.enabled ? 'ligadas' : 'desligadas'}`],
        ['capsula', 'Capturas', fmt(cfg.stats.captures)],
        ['ligado', 'Sistemas', `${on}/${Object.keys(MODULES).length} ligados`]
      ]));
      body.push(ui.gap());
      body.push(ui.title('cadeado', 'Cargos'));
      body.push(ui.fields([
        ['cadeado', 'Admin do bot', cfg.adminRoleId ? `<@&${cfg.adminRoleId}>` : 'nenhum (só quem tem Gerenciar Servidor)'],
        ['coroa', 'Campeão da Liga', cfg.championRoleId ? `<@&${cfg.championRoleId}>` : 'nenhum']
      ]));
      body.push(ui.roleSelect(`adm:role:${uid}`, 'Cargo de admin do bot (vazio = nenhum)', { defaults: cfg.adminRoleId ? [cfg.adminRoleId] : [] }));
      body.push(ui.roleSelect(`adm:champ:${uid}`, 'Cargo dado ao campeão da Liga (vazio = nenhum)', { defaults: cfg.championRoleId ? [cfg.championRoleId] : [] }));
      break;
    }
    case 'spawn': {
      const s = cfg.spawn;
      body.push(ui.text([
        `${e('power')} Aparições: ${onOff(s.enabled)} • Lendários: ${onOff(s.legendaries)} (×${s.legendaryMult})`,
        `${e('relogio')} A cada **${s.intervalMin}–${s.intervalMax} min** ou a cada **${s.messagesPerSpawn}** mensagens • fogem em **${s.despawnMinutes} min**`,
        `${e('brilho')} Chance de brilhante: **1/${fmt(s.shinyRate)}** • ${e('sino')} Cargo avisado: ${s.pingRoleId ? `<@&${s.pingRoleId}>` : 'nenhum'}`,
        `${e('canal')} Canais: ${s.channels.length ? s.channels.map(c => `<#${c.id}> (${c.zone === 'auto' ? 'zona automática' : ZONE[c.zone]?.name})`).join(', ') : '**nenhum — configure abaixo!**'}`
      ].join('\n')));
      body.push(ui.channelSelect(`adm:spch:${uid}`, 'Canais de aparição (até 10)', { min: 0, max: 10, defaults: s.channels.map(c => c.id) }));
      for (const c of s.channels.slice(0, 4)) {
        const chName = `#${i.guild?.channels.cache.get(c.id)?.name || c.id}`;
        body.push(ui.select(`adm:spz:${uid}:${c.id}`, `Zona de ${chName}`, [{ label: `${chName}: zona automática`, value: 'auto', icon: 'globo', default: c.zone === 'auto' }, ...ZONES.map(z => ({ label: `${chName}: ${z.name}`, value: z.id, description: `Nv. ${z.levels[0]}–${z.levels[1]}`, default: c.zone === z.id }))]));
      }
      body.push(ui.roleSelect(`adm:spping:${uid}`, 'Cargo avisado nas aparições (vazio = nenhum)', { defaults: s.pingRoleId ? [s.pingRoleId] : [] }));
      body.push(ui.row(
        ui.btn(`adm:sptog:${uid}`, s.enabled ? 'Desligar aparições' : 'Ligar aparições', { style: s.enabled ? 'danger' : 'success', icon: 'power' }),
        ui.btn(`adm:spleg:${uid}`, s.legendaries ? 'Sem lendários' : 'Com lendários', { icon: 'r_lendario' }),
        ui.btn(`adm:spnum:${uid}`, 'Tempos e chances', { icon: 'ajustes' }),
        ui.btn(`adm:spnow:${uid}`, 'Aparição agora', { style: 'primary', icon: 'brilho' }),
        ui.btn(`adm:spsp:${uid}`, 'Espécie específica', { icon: 'busca' })
      ));
      break;
    }
    case 'logs': {
      body.push(ui.text(`${e('logs')} Canal de registros: ${cfg.logs.channelId ? `<#${cfg.logs.channelId}>` : '**nenhum**'}\n${Object.entries(CATEGORIES).map(([k, v]) => `${e(v.icon)} ${v.name}: ${cfg.logs.events.get(k) === false ? 'não' : '**sim**'}`).join(' • ')}`));
      body.push(ui.channelSelect(`adm:logch:${uid}`, 'Canal de registros (vazio = desligado)', { defaults: cfg.logs.channelId ? [cfg.logs.channelId] : [] }));
      body.push(ui.select(`adm:logev:${uid}`, 'Eventos registrados', Object.entries(CATEGORIES).map(([k, v]) => ({ label: v.name, value: k, icon: v.icon, default: cfg.logs.events.get(k) !== false })), { min: 0, max: Object.keys(CATEGORIES).length }));
      break;
    }
    case 'eco': {
      const x = cfg.economy;
      body.push(ui.text([
        `${e('moedas')} Moedas iniciais **${fmt(x.startMoney)}** • diário base **${fmt(x.dailyBase)}**`,
        `${e('grafico')} Multiplicadores: moedas **×${x.moneyMult}** • XP **×${x.xpMult}** • captura **×${x.catchMult}** • chocagem **×${x.hatchMult}**`,
        `${e('relogio')} Recargas: explorar **${x.exploreCooldown}s** • expedição **${x.expeditionCooldown} min** • treino **${x.trainCooldown} min** • ovo a cada **${x.eggMinutes} min**`
      ].join('\n')));
      body.push(ui.row(ui.btn(`adm:eco1:${uid}`, 'Moedas e multiplicadores', { icon: 'moedas' }), ui.btn(`adm:eco2:${uid}`, 'Recargas e tempos', { icon: 'relogio' })));
      break;
    }
    case 'mods': {
      // lista com o estado de cada módulo + uma grade de botões (verde = ligado); cabe nos 40 componentes
      const keys = Object.keys(MODULES);
      const active = keys.filter(k => cfg.modules[k] !== false).length;
      body.push(ui.title('ligado', 'Sistemas do jogo', `${active}/${keys.length} ligados • clique para ligar ou desligar`));
      body.push(ui.text(keys.map(k => `${e(cfg.modules[k] !== false ? 'ligado' : 'desligado')} ${e(MODULE_INFO[k][0])} **${MODULES[k]}** — ${MODULE_INFO[k][1]}`).join('\n')));
      for (let n = 0; n < keys.length; n += 5) {
        body.push(ui.row(...keys.slice(n, n + 5).map(k => {
          const on = cfg.modules[k] !== false;
          return ui.btn(`adm:mod1:${uid}:${k}`, MODULES[k].replace(' e Mercador', ''), { style: on ? 'success' : 'secondary', icon: MODULE_INFO[k][0] });
        })));
      }
      body.push(ui.text('-# Desligar um sistema esconde as ações dele para todos, mas não apaga o progresso de ninguém.'));
      break;
    }
    case 'pvp': {
      const b = cfg.battle;
      body.push(ui.text(`${e('batalha')} Até **${b.pvpTeamSize}** primais por time • níveis ${b.pvpNormalize ? `normalizados no **${b.pvpLevel}**` : '**reais**'}`));
      body.push(ui.row(ui.btn(`adm:pvpn:${uid}`, b.pvpNormalize ? 'Usar níveis reais' : 'Normalizar níveis', { icon: 'ajustes' }), ui.btn(`adm:pvpm:${uid}`, 'Tamanho e nível', { icon: 'editar' })));
      break;
    }
    case 'art': return artPage(i, 0, notice);
    case 'tools': {
      body.push(ui.text(`${e('ferramentas')} Escolha um treinador para dar moedas e itens ou apagar a conta.`));
      body.push(ui.userSelect(`adm:tuser:${uid}`, 'Escolha um treinador'));
      break;
    }
  }
  body.push(ui.sep(), nav(uid, section));
  return ui.send(i, ui.view(ui.container(body), { ephemeral: true }));
}

// ── Artes ──
async function artPage(i, page = 0, notice) {
  const cfg = await guard(i);
  const uid = i.user.id;
  const pages = Math.ceil(ORDER.length / 25);
  page = Math.max(0, Math.min(pages - 1, Number(page) || 0));
  const slice = ORDER.slice(page * 25, page * 25 + 25);
  const custom = [...cfg.art.keys()];
  return ui.send(i, ui.view(ui.container(
    ui.hero('imagem', 'Artes das espécies', `${custom.length} espécie(s) com arte personalizada`),
    notice ? ui.text(notice) : null,
    ui.text(`Por padrão, cada espécie usa um desenho simples. Para usar ilustrações próprias (como as dos seus exemplos), escolha a espécie e cole o **link direto de uma imagem PNG/JPG/WebP** (de preferência com fundo transparente, 512×512). A arte é usada em **todas** as imagens geradas.\n-# Deixe o link vazio para voltar ao desenho padrão.`),
    ui.select(`adm:artsel:${uid}`, `Espécies ${page * 25 + 1}–${page * 25 + slice.length}`, slice.map(id => ({ label: `#${String(SPECIES[id].num).padStart(3, '0')} ${SPECIES[id].name}`, value: id, description: cfg.art.get(id) ? 'Arte personalizada' : 'Desenho padrão', icon: cfg.art.get(id) ? 'imagem' : 'pata' }))),
    ui.row(ui.btn(`adm:artpg:${uid}:${page - 1}`, 'Anterior', { icon: 'ant', disabled: page <= 0 }), ui.btn(`adm:artpg:${uid}:${page + 1}`, 'Próxima', { icon: 'prox', disabled: page >= pages - 1 })),
    ui.sep(), nav(uid, 'art')
  ), { ephemeral: true }));
}

async function artModal(i, sid) {
  const cfg = await guard(i);
  if (!SPECIES[sid]) throw new UserError('Espécie inválida.');
  return i.showModal(ui.modal(`adm:artm:${i.user.id}:${sid}`, `Arte de ${SPECIES[sid].name}`, ui.input('url', 'Link direto da imagem (vazio = padrão)', { value: cfg.art.get(sid) || '', required: false, max: 400, placeholder: 'https://...' })));
}

async function setArt(i, sid, client) {
  const cfg = await guard(i);
  const url = String(ui.field(i, 'url') || '').trim();
  if (url && !/^https?:\/\/\S+$/i.test(url)) throw new UserError('Use um link começando com https://');
  if (url) {
    // testa se a imagem carrega
    try { const { speciesImage } = require('../render/sprites'); const img = await speciesImage(sid, url); if (!img) throw new Error('vazia'); }
    catch { throw new UserError('Não consegui carregar essa imagem. Use um link direto para o arquivo (terminando em .png, .jpg ou .webp).', { icon: 'imagem' }); }
    cfg.art.set(sid, url);
  } else cfg.art.delete(sid);
  await saveConfig(cfg);
  clearArtCache();
  log(client, i.guildId, 'admin', 'Arte alterada', [`<@${i.user.id}> ${url ? 'definiu' : 'removeu'} a arte de **${SPECIES[sid].name}**.`]);
  return artPage(i, Math.floor(ORDER.indexOf(sid) / 25), `${e('sim')} Arte de **${SPECIES[sid].name}** ${url ? 'atualizada' : 'restaurada para o padrão'}.`);
}

// ── Modais numéricos ──
function numModal(i, id, title, fields) {
  return i.showModal(ui.modal(`adm:${id}:${i.user.id}`, title, ...fields.map(([key, label, value]) => ui.input(key, label, { value: String(value), max: 10 }))));
}
const num = (i, k, min, max, def, float = false) => {
  const raw = String(ui.field(i, k) || '').replace(',', '.').trim();
  const v = float ? parseFloat(raw) : parseInt(raw, 10);
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
};

async function tools(i, targetId, notice) {
  await guard(i);
  const uid = i.user.id;
  const t = await trainers.get(i.guildId, targetId);
  return ui.send(i, ui.view(ui.container(
    ui.hero('ferramentas', 'Ferramentas de treinador', t ? t.name : 'sem conta'),
    notice ? ui.text(notice) : null,
    ui.text(t ? `<@${targetId}> • ${e('moedas')} **${fmt(t.money)}** • ${e('insignia')} **${t.badges.length}/8** • ${e('codex')} **${t.codex.caught.length}** espécies` : `<@${targetId}> ainda não tem conta de treinador.`),
    t ? ui.row(
      ui.btn(`adm:give:${uid}:${targetId}`, 'Dar moedas/itens', { style: 'success', icon: 'diario' }),
      ui.btn(`adm:badges:${uid}:${targetId}`, 'Dar todas as insígnias', { icon: 'insignia' }),
      ui.btn(`adm:reset:${uid}:${targetId}`, 'Apagar conta', { style: 'danger', icon: 'lixo' })
    ) : null,
    ui.sep(), nav(uid, 'tools')
  ), { ephemeral: true }));
}

const commands = [{
  data: new SlashCommandBuilder().setName('painel').setDescription('Painel de configuração do Primalis (administradores).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  ephemeral: true,
  run: i => show(i, 'geral')
}];

const NO_DEFER = new Set(['spnum', 'spsp', 'eco1', 'eco2', 'pvpm', 'artsel', 'give']);

async function component(i, { action, args }, client) {
  const uid = i.user.id;
  const cfg = await guard(i);
  const v = i.values || [];
  const done = async (section, msg, logMsg) => {
    await saveConfig(cfg);
    if (logMsg) log(client, i.guildId, 'admin', 'Configuração alterada', [`<@${uid}> ${logMsg}`]);
    return show(i, section, `${e('sim')} ${msg}`);
  };
  switch (action) {
    case 'sec': return show(i, v[0]);
    case 'role': cfg.adminRoleId = v[0] || null; return done('geral', 'Cargo de admin atualizado.', 'alterou o cargo de admin.');
    case 'champ': cfg.championRoleId = v[0] || null; return done('geral', 'Cargo de campeão atualizado.');
    case 'spch': {
      cfg.spawn.channels = v.map(id => cfg.spawn.channels.find(c => c.id === id) || { id, zone: 'auto' });
      spawner.reschedule(cfg);
      return done('spawn', `${v.length} canal(is) de aparição configurado(s).`, `definiu ${v.length} canais de aparição.`);
    }
    case 'spz': {
      const ch = cfg.spawn.channels.find(c => c.id === args[0]);
      if (!ch) throw new UserError('Canal não configurado.');
      ch.zone = v[0] === 'auto' || ZONE[v[0]] ? v[0] : 'auto';
      cfg.markModified('spawn.channels');
      return done('spawn', `Zona de <#${ch.id}>: **${ch.zone === 'auto' ? 'automática' : ZONE[ch.zone].name}**.`);
    }
    case 'spping': cfg.spawn.pingRoleId = v[0] || null; return done('spawn', 'Cargo de aviso atualizado.');
    case 'sptog': cfg.spawn.enabled = !cfg.spawn.enabled; return done('spawn', `Aparições ${cfg.spawn.enabled ? 'ligadas' : 'desligadas'}.`, `${cfg.spawn.enabled ? 'ligou' : 'desligou'} as aparições.`);
    case 'spleg': cfg.spawn.legendaries = !cfg.spawn.legendaries; return done('spawn', `Lendários ${cfg.spawn.legendaries ? 'liberados' : 'desativados'} nas aparições.`);
    case 'spnum': return numModal(i, 'spnumm', 'Tempos e chances', [['min', 'Intervalo mínimo (min)', cfg.spawn.intervalMin], ['max', 'Intervalo máximo (min)', cfg.spawn.intervalMax], ['msgs', 'Mensagens por aparição (0 = desligado)', cfg.spawn.messagesPerSpawn], ['despawn', 'Minutos até fugir', cfg.spawn.despawnMinutes], ['shiny', 'Chance de brilhante (1 em N)', cfg.spawn.shinyRate]]);
    case 'spnumm': {
      cfg.spawn.intervalMin = num(i, 'min', 1, 1440, cfg.spawn.intervalMin);
      cfg.spawn.intervalMax = Math.max(cfg.spawn.intervalMin, num(i, 'max', 1, 1440, cfg.spawn.intervalMax));
      cfg.spawn.messagesPerSpawn = num(i, 'msgs', 0, 10000, cfg.spawn.messagesPerSpawn);
      cfg.spawn.despawnMinutes = num(i, 'despawn', 1, 240, cfg.spawn.despawnMinutes);
      cfg.spawn.shinyRate = num(i, 'shiny', 1, 100000, cfg.spawn.shinyRate);
      spawner.reschedule(cfg);
      return done('spawn', 'Tempos e chances atualizados.', 'alterou tempos de aparição.');
    }
    case 'spnow': {
      const chId = cfg.spawn.channels.some(c => c.id === i.channelId) ? i.channelId : cfg.spawn.channels[0]?.id || i.channelId;
      const sp = await spawner.spawn(client, i.guildId, chId);
      return show(i, 'spawn', sp ? `${e('brilho')} Um **${SPECIES[sp.creature.speciesId].name}** apareceu em <#${chId}>!` : `${e('alerta')} Não consegui enviar a aparição em <#${chId}> (verifique as permissões do bot).`);
    }
    case 'spsp': return i.showModal(ui.modal(`adm:spspm:${uid}`, 'Aparição específica', ui.input('sp', 'Espécie (nome ou número)', { max: 30 }), ui.input('lvl', 'Nível (vazio = da zona)', { required: false, max: 3 }), ui.input('shiny', 'Brilhante? (sim/não)', { required: false, max: 3, value: 'não' })));
    case 'spspm': {
      const sp = findSpecies(ui.field(i, 'sp'));
      if (!sp) throw new UserError('Espécie não encontrada.');
      const lvlRaw = String(ui.field(i, 'lvl') || '').trim();
      const shiny = /^s/i.test(String(ui.field(i, 'shiny') || ''));
      const sp2 = await spawner.spawn(client, i.guildId, i.channelId, { speciesId: sp.id, level: lvlRaw ? clampInt(lvlRaw, 1, 120, 10) : undefined, shiny });
      log(client, i.guildId, 'admin', 'Aparição forçada', [`<@${uid}> fez **${sp.name}** aparecer em <#${i.channelId}>.`]);
      return show(i, 'spawn', sp2 ? `${e('brilho')} **${sp.name}** apareceu neste canal!` : `${e('alerta')} Falha ao enviar a aparição aqui.`);
    }
    case 'logch': cfg.logs.channelId = v[0] || null; return done('logs', 'Canal de registros atualizado.');
    case 'logev': for (const k of Object.keys(CATEGORIES)) cfg.logs.events.set(k, v.includes(k)); return done('logs', 'Eventos registrados atualizados.');
    case 'eco1': return numModal(i, 'eco1m', 'Moedas e multiplicadores', [['start', 'Moedas iniciais', cfg.economy.startMoney], ['daily', 'Diário base', cfg.economy.dailyBase], ['money', 'Multiplicador de moedas', cfg.economy.moneyMult], ['xp', 'Multiplicador de XP', cfg.economy.xpMult], ['catch', 'Multiplicador de captura', cfg.economy.catchMult]]);
    case 'eco1m': {
      const x = cfg.economy;
      x.startMoney = num(i, 'start', 0, 1e7, x.startMoney); x.dailyBase = num(i, 'daily', 0, 1e7, x.dailyBase);
      x.moneyMult = num(i, 'money', 0.1, 20, x.moneyMult, true); x.xpMult = num(i, 'xp', 0.1, 20, x.xpMult, true); x.catchMult = num(i, 'catch', 0.1, 10, x.catchMult, true);
      return done('eco', 'Economia atualizada.', 'alterou a economia.');
    }
    case 'eco2': return numModal(i, 'eco2m', 'Recargas e tempos', [['explore', 'Recarga de explorar (segundos)', cfg.economy.exploreCooldown], ['exp', 'Recarga de expedição (minutos)', cfg.economy.expeditionCooldown], ['train', 'Recarga de treino (minutos)', cfg.economy.trainCooldown], ['egg', 'Minutos para gerar ovo', cfg.economy.eggMinutes], ['hatch', 'Velocidade de chocagem (×)', cfg.economy.hatchMult]]);
    case 'eco2m': {
      const x = cfg.economy;
      x.exploreCooldown = num(i, 'explore', 0, 3600, x.exploreCooldown); x.expeditionCooldown = num(i, 'exp', 0, 1440, x.expeditionCooldown);
      x.trainCooldown = num(i, 'train', 0, 1440, x.trainCooldown); x.eggMinutes = num(i, 'egg', 1, 10080, x.eggMinutes); x.hatchMult = num(i, 'hatch', 0.1, 50, x.hatchMult, true);
      return done('eco', 'Tempos atualizados.', 'alterou recargas e tempos.');
    }
    case 'mods': for (const k of Object.keys(MODULES)) cfg.modules[k] = v.includes(k); return done('mods', 'Módulos atualizados.', `módulos ativos: ${v.map(k => MODULES[k]).join(', ') || 'nenhum'}.`);
    case 'mod1': {
      const k = args[0];
      if (!MODULES[k]) throw new UserError('Módulo inválido.');
      cfg.modules[k] = cfg.modules[k] === false;
      return done('mods', `**${MODULES[k]}** ${cfg.modules[k] ? 'ligado' : 'desligado'}.`, `${cfg.modules[k] ? 'ligou' : 'desligou'} o módulo ${MODULES[k]}.`);
    }
    case 'pvpn': cfg.battle.pvpNormalize = !cfg.battle.pvpNormalize; return done('pvp', 'Regra de nível do PvP atualizada.');
    case 'pvpm': return numModal(i, 'pvpmm', 'Batalhas PvP', [['size', 'Primais por time (1 a 6)', cfg.battle.pvpTeamSize], ['lvl', 'Nível normalizado (1 a 120)', cfg.battle.pvpLevel]]);
    case 'pvpmm': cfg.battle.pvpTeamSize = num(i, 'size', 1, 6, cfg.battle.pvpTeamSize); cfg.battle.pvpLevel = num(i, 'lvl', 1, 120, cfg.battle.pvpLevel); return done('pvp', 'PvP atualizado.');
    case 'artpg': return artPage(i, args[0]);
    case 'artsel': return artModal(i, v[0]);
    case 'artm': return setArt(i, args[0], client);
    case 'tuser': return tools(i, v[0]);
    case 'give': return i.showModal(ui.modal(`adm:givem:${uid}:${args[0]}`, 'Dar moedas e itens', ui.input('money', 'Moedas (pode ser negativo)', { required: false, max: 10, value: '0' }), ui.input('item', 'Item (nome ou id, opcional)', { required: false, max: 40 }), ui.input('qty', 'Quantidade do item', { required: false, max: 4, value: '1' })));
    case 'givem': {
      const t = await trainers.get(i.guildId, args[0]);
      if (!t) throw new UserError('Treinador não encontrado.');
      const money = parseInt(String(ui.field(i, 'money') || '0').replace(/[^\d-]/g, ''), 10) || 0;
      const q = String(ui.field(i, 'item') || '').trim().toLowerCase();
      const item = q ? (ITEMS[q] || Object.values(ITEMS).find(x => x.name.toLowerCase() === q)) : null;
      if (q && !item) throw new UserError(`Item **${q}** não encontrado.`);
      const qty = clampInt(ui.field(i, 'qty'), 1, 9999, 1);
      if (money) trainers.addMoney(t, money);
      if (item) trainers.addItem(t, item.id, qty);
      await t.save();
      const what = [money ? `${fmt(money)} moedas` : null, item ? `${qty}× ${item.name}` : null].filter(Boolean).join(' e ') || 'nada';
      log(client, i.guildId, 'admin', 'Itens concedidos', [`<@${uid}> deu ${what} para <@${t.userId}>.`]);
      return tools(i, t.userId, `${e('sim')} Entregue: **${what}**.`);
    }
    case 'badges': {
      const t = await trainers.get(i.guildId, args[0]);
      if (!t) throw new UserError('Treinador não encontrado.');
      t.badges = require('../data/world').regionOf(t).arenas.map(a => a.id);
      await t.save();
      log(client, i.guildId, 'admin', 'Insígnias concedidas', [`<@${uid}> deu as 8 insígnias para <@${t.userId}>.`]);
      return tools(i, t.userId, `${e('insignia')} Todas as insígnias foram concedidas.`);
    }
    case 'reset': return ui.send(i, ui.view(ui.container(
      ui.hero('alerta', 'Apagar conta?', 'Ação permanente'),
      ui.text(`Todos os dados de <@${args[0]}> (primais, itens, insígnias) serão apagados.`),
      ui.row(ui.btn(`adm:resetok:${uid}:${args[0]}`, 'Apagar tudo', { style: 'danger', icon: 'lixo' }), ui.btn(`adm:tuser2:${uid}:${args[0]}`, 'Cancelar', { icon: 'voltar' }))
    ), { ephemeral: true }));
    case 'tuser2': return tools(i, args[0]);
    case 'resetok': {
      const n = await require('./profile').wipe(i.guildId, args[0]);
      log(client, i.guildId, 'conta', 'Conta apagada por admin', [`<@${uid}> apagou a conta de <@${args[0]}> (${n} primais).`]);
      return show(i, 'tools', `${e('lixo')} Conta de <@${args[0]}> apagada (${n} primais).`);
    }
  }
}

module.exports = { ns: 'adm', commands, component, noDefer: NO_DEFER };
