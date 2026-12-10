'use strict';
// /index — enciclopédia completa de todos os primais (independe do Códex do jogador): linha evolutiva com
// os níveis, golpes que aprende, elementos, fraquezas, vantagens, características e onde aparece.
// Filtros por elemento e por região, que podem ser usados juntos.
const { SlashCommandBuilder } = require('discord.js');
const { SPECIES, ORDER, RARITY, PREVO } = require('../data/species');
const { MOVES } = require('../data/moves');
const { TYPES, CHART, effectiveness } = require('../data/types');
const { ITEMS } = require('../data/items');
const { ZONES, ZONE, STAT_NAMES, STAT_KEYS } = require('../data/world');
const { learnset } = require('../engine/stats');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, typeE, typesE, itemE } = require('../util/emojis');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');

const PER_PAGE = 15;
const ANY = '-';
const TYPE_IDS = Object.keys(TYPES);
const pad = n => String(n).padStart(3, '0');
const CAT_NAME = { F: 'Físico', E: 'Especial', S: 'Status' };
const GROWTH_NAME = { rapido: 'Rápido', medio: 'Médio', medio_lento: 'Médio-lento', lento: 'Lento' };
const EGG_NAME = { planta: 'Planta', indef: 'Indefinido', agua: 'Água', humanoide: 'Humanoide', dragao: 'Dragão', amorfo: 'Amorfo', voo: 'Voo', mineral: 'Mineral', inseto: 'Inseto', campo: 'Campo', fada: 'Fada', monstro: 'Monstro' };
const cap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);

// regiões onde a espécie aparece na natureza
const zonesOf = id => ZONES.filter(z => z.species.includes(id));

// linha evolutiva completa (da forma base até a final)
function chain(id) {
  let base = id;
  while (PREVO[base]) base = PREVO[base];
  const out = [base];
  let cur = SPECIES[base];
  while (cur?.evo && SPECIES[cur.evo.to] && !out.includes(cur.evo.to)) { out.push(cur.evo.to); cur = SPECIES[cur.evo.to]; }
  return out;
}

function evoCondition(evo) {
  if (!evo) return null;
  if (evo.level) return `Nv. ${evo.level}`;
  if (evo.item) return `${itemE(evo.item)} ${ITEMS[evo.item]?.name || evo.item}`;
  if (evo.trade) return `${e('troca')} troca`;
  return '?';
}

function filtered(type, zone) {
  return ORDER.filter(id => {
    const sp = SPECIES[id];
    if (type !== ANY && !sp.types.includes(type)) return false;
    if (zone !== ANY && !ZONE[zone]?.species.includes(id)) return false;
    return true;
  });
}

const typeLabel = t => (t === ANY ? 'todos os elementos' : TYPES[t]?.name || t);
const zoneLabel = z => (z === ANY ? 'todas as regiões' : ZONE[z]?.name || z);
const norm = v => (v && v !== 'undefined' ? v : ANY);

// ── Lista filtrada ──
async function listView(i, { type = ANY, zone = ANY, page = 0 } = {}) {
  const uid = i.user.id;
  type = TYPES[type] ? type : ANY;
  zone = ZONE[zone] ? zone : ANY;
  const list = filtered(type, zone);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  page = Math.max(0, Math.min(pages - 1, Number(page) || 0));
  const slice = list.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  const lines = slice.map(id => {
    const sp = SPECIES[id];
    const evo = sp.evo && SPECIES[sp.evo.to] ? ` → ${SPECIES[sp.evo.to].name} (${evoCondition(sp.evo)})` : '';
    return `\`#${pad(sp.num)}\` ${typesE(sp.types)} **${sp.name}** • ${e(`r_${sp.rarity}`)} ${RARITY[sp.rarity].name}${evo}`;
  });
  const filters = `${e('busca')} Elemento: **${cap(typeLabel(type))}** • Região: **${cap(zoneLabel(zone))}**`;
  return ui.send(i, ui.view(ui.container(
    ui.hero('codex', 'Índex Primal', `${list.length} de ${ORDER.length} primais • página ${page + 1}/${pages}`),
    ui.text(`${filters}\n-# Use os dois filtros juntos para refinar a busca. Escolha um primal para ver todos os dados.`),
    ui.text(lines.length ? lines.join('\n') : `${e('busca')} Nenhum primal com esses filtros.`),
    ui.sep(),
    slice.length ? ui.select(`ix:pick:${uid}:${type}:${zone}:${page}`, 'Ver os dados de um primal', slice.map(id => {
      const sp = SPECIES[id];
      return { label: `#${pad(sp.num)} ${sp.name}`, value: id, description: `${sp.types.length > 2 ? 'Todos os elementos' : sp.types.map(t => TYPES[t].name).join(' / ')} • ${RARITY[sp.rarity].name}`, icon: `t_${sp.types[0]}` };
    })) : null,
    ui.select(`ix:ft:${uid}:${zone}`, 'Filtrar por elemento', [
      { label: 'Todos os elementos', value: ANY, icon: 'codex', default: type === ANY },
      ...TYPE_IDS.map(t => ({ label: TYPES[t].name, value: t, description: `${filtered(t, zone).length} primais`, icon: `t_${t}`, default: type === t }))
    ]),
    ui.select(`ix:fz:${uid}:${type}`, 'Filtrar por região', [
      { label: 'Todas as regiões', value: ANY, icon: 'mapa', default: zone === ANY },
      ...ZONES.map(z => ({ label: z.name, value: z.id, description: `Nv. ${z.levels[0]} a ${z.levels[1]} • ${filtered(type, z.id).length} primais`, icon: 'mapa', default: zone === z.id }))
    ]),
    ui.row(
      ui.btn(`ix:list:${uid}:${type}:${zone}:${page - 1}`, 'Anterior', { icon: 'ant', disabled: page <= 0 }),
      ui.btn(`ix:list:${uid}:${type}:${zone}:${page + 1}`, 'Próxima', { icon: 'prox', disabled: page >= pages - 1 }),
      ui.btn(`ix:list:${uid}:${ANY}:${ANY}:0`, 'Limpar filtros', { icon: 'atualizar', disabled: type === ANY && zone === ANY })
    )
  ), { ephemeral: true }));
}

// ── Ficha completa ──
function defenseLines(sp) {
  if (sp.types.length > 2) return [`${e('escudo')} Recebe dano **normal** de todos os elementos.`];
  const by = {};
  for (const t of TYPE_IDS) {
    const m = effectiveness(t, sp.types);
    if (m !== 1) (by[m] = by[m] || []).push(t);
  }
  const fmtList = ts => ts.map(t => `${typeE(t)} ${TYPES[t].name}`).join(', ');
  const out = [];
  if (by[4]) out.push(`**Fraqueza ×4:** ${fmtList(by[4])}`);
  if (by[2]) out.push(`**Fraco contra (×2):** ${fmtList(by[2])}`);
  if (by[0.5]) out.push(`**Resiste (×½):** ${fmtList(by[0.5])}`);
  if (by[0.25]) out.push(`**Resiste muito (×¼):** ${fmtList(by[0.25])}`);
  if (by[0]) out.push(`**Imune:** ${fmtList(by[0])}`);
  return out.length ? out : ['Recebe dano normal de todos os elementos.'];
}

// vantagens no ataque: o que os golpes dos próprios elementos acertam bem ou mal
function attackLines(sp) {
  const strong = new Set();
  const weak = new Set();
  for (const own of sp.types) for (const [t, m] of Object.entries(CHART[own] || {})) { if (m > 1) strong.add(t); else if (m < 1) weak.add(t); }
  for (const t of strong) weak.delete(t);
  const fmtList = ts => [...ts].map(t => `${typeE(t)} ${TYPES[t]?.name || t}`).join(', ');
  return [
    strong.size ? `**Vantagem contra:** ${fmtList(strong)}` : '**Vantagem contra:** nenhum elemento em especial',
    weak.size ? `**Pouco efetivo contra:** ${fmtList(weak)}` : null
  ].filter(Boolean);
}

function evolutionLines(sp) {
  const ids = chain(sp.id);
  if (ids.length === 1) return ['Não evolui.'];
  const parts = ids.map((id, k) => {
    const name = id === sp.id ? `**${SPECIES[id].name}**` : SPECIES[id].name;
    return k === 0 ? name : `→ *(${evoCondition(SPECIES[ids[k - 1]].evo)})* ${name}`;
  });
  const next = sp.evo && SPECIES[sp.evo.to] ? `-# Próxima forma: **${SPECIES[sp.evo.to].name}** (${evoCondition(sp.evo)})` : '-# Forma final da linha.';
  return [parts.join(' '), next];
}

function traitLines(sp) {
  const total = STAT_KEYS.reduce((a, k) => a + sp.base[k], 0);
  const gender = sp.female == null ? 'sem gênero' : `${Math.round(sp.female * 100)}% fêmea • ${Math.round((1 - sp.female) * 100)}% macho`;
  const yieldTxt = Object.entries(sp.yield || {}).map(([k, v]) => `+${v} ${STAT_NAMES[k]}`).join(', ') || '—';
  const sig = (sp.signature || []).map(([lv, id]) => MOVES[id] && `${typeE(MOVES[id].type)} **${MOVES[id].name}** (Nv. ${lv})`).filter(Boolean);
  return [
    `**Atributos base** (total ${total}): ${STAT_KEYS.map(k => `${STAT_NAMES[k]} ${sp.base[k]}`).join(' • ')}`,
    `**Crescimento:** ${GROWTH_NAME[sp.growth] || sp.growth} • **Taxa de captura:** ${sp.catchRate} • **Gênero:** ${gender}`,
    `**Grupo de ovo:** ${EGG_NAME[sp.egg] || cap(sp.egg) || '—'}${sp.hatchMinutes ? ` (choca em ${sp.hatchMinutes} min)` : ''} • **Treino ao derrotar:** ${yieldTxt}`,
    sig.length ? `${e('brilho')} **Golpes exclusivos:** ${sig.join(', ')}` : null,
    sp.starter ? `${e('broto')} Pode ser escolhido como **primal inicial**.` : null
  ].filter(Boolean);
}

function whereLines(sp) {
  const zs = zonesOf(sp.id);
  if (zs.length) return [zs.map(z => `${e('mapa')} ${z.name} (Nv. ${z.levels[0]} a ${z.levels[1]})`).join('\n')];
  if (sp.starter) return ['Primal inicial (também nasce de ovos).'];
  if (PREVO[sp.id]) return [`Não aparece na natureza: obtido evoluindo **${SPECIES[PREVO[sp.id]].name}**.`];
  return ['Só por eventos ou aparições especiais.'];
}

function movesText(sp) {
  return learnset(sp.id).map(([lv, id]) => {
    const m = MOVES[id];
    const parts = [TYPES[m.type].name, CAT_NAME[m.cat] || m.cat];
    if (m.power) parts.push(`Poder ${m.power}`);
    parts.push(m.acc ? `Prec. ${m.acc}` : 'Sempre acerta');
    parts.push(`PP ${m.pp}`);
    return `\`Nv. ${String(lv).padStart(2, ' ')}\` ${typeE(m.type)} **${m.name}**${m.signature ? ` ${e('brilho')}` : ''} · ${parts.join(' · ')}`;
  }).join('\n');
}

async function detailView(i, id, { type = ANY, zone = ANY, tab = 'info' } = {}) {
  const sp = SPECIES[id];
  if (!sp) throw new UserError('Primal não encontrado no Índex.', { icon: 'busca' });
  const uid = i.user.id;
  const cfg = await getConfig(i.guildId);
  const list = filtered(type, zone);
  const pos = list.indexOf(id);
  const prev = pos > 0 ? list[pos - 1] : null;
  const next = pos >= 0 && pos < list.length - 1 ? list[pos + 1] : null;
  const files = [];
  const body = [ui.hero('codex', `#${pad(sp.num)} ${sp.name}`, `${sp.types.length > 2 ? 'Todos os elementos' : sp.types.map(t => TYPES[t].name).join(' / ')} • ${RARITY[sp.rarity].name}`)];
  if (tab === 'moves') {
    body.push(ui.text(`### ${e('pergaminho')} Golpes que aprende\n-# Por nível. ${e('brilho')} = golpe exclusivo.`), ui.text(movesText(sp)));
  } else {
    const img = await cards.codexCard(sp.id, { seen: true, caught: true, art: artMap(cfg)[sp.id] });
    files.push(ui.file(img, 'index.png'));
    body.push(
      ui.gallery('index.png'),
      ui.text(`${typesE(sp.types, true)} • ${e(`r_${sp.rarity}`)} ${RARITY[sp.rarity].name}\n-# ${sp.desc}`),
      ui.text(`### ${e('magia')} Linha evolutiva\n${evolutionLines(sp).join('\n')}`),
      ui.text(`### ${e('escudo')} Defesa\n${defenseLines(sp).join('\n')}\n### ${e('espada')} Ataque\n${attackLines(sp).join('\n')}`),
      ui.text(`### ${e('mapa')} Onde encontrar\n${whereLines(sp).join('\n')}`),
      ui.text(`### ${e('info')} Características\n${traitLines(sp).join('\n')}`)
    );
  }
  const ctx = `${type}:${zone}`;
  body.push(
    ui.sep(),
    ui.row(
      ui.btn(`ix:v:${uid}:${id}:${ctx}:info`, 'Dados', { icon: 'info', style: tab === 'info' ? 'primary' : 'secondary', disabled: tab === 'info' }),
      ui.btn(`ix:v:${uid}:${id}:${ctx}:moves`, 'Golpes', { icon: 'pergaminho', style: tab === 'moves' ? 'primary' : 'secondary', disabled: tab === 'moves' }),
      ui.btn(`ix:v:${uid}:${prev || id}:${ctx}:${tab}:p`, 'Anterior', { icon: 'ant', disabled: !prev }),
      ui.btn(`ix:v:${uid}:${next || id}:${ctx}:${tab}:n`, 'Próximo', { icon: 'prox', disabled: !next }),
      ui.btn(`ix:list:${uid}:${ctx}:${Math.max(0, Math.floor(pos / PER_PAGE))}`, 'Lista', { icon: 'voltar' })
    )
  );
  return ui.send(i, ui.view(ui.container(body), { files, ephemeral: true }));
}

// ── Comando ──
const command = new SlashCommandBuilder()
  .setName('index')
  .setDescription('Índex com os dados de todos os primais: evolução, golpes, elementos, fraquezas e onde encontrar.')
  .addStringOption(o => o.setName('primal').setDescription('Abrir direto a ficha de um primal').setAutocomplete(true))
  .addStringOption(o => o.setName('elemento').setDescription('Filtrar por elemento').addChoices(...TYPE_IDS.map(t => ({ name: TYPES[t].name, value: t }))))
  .addStringOption(o => o.setName('regiao').setDescription('Filtrar por região').addChoices(...ZONES.map(z => ({ name: z.name, value: z.id }))));

async function run(i) {
  const type = i.options?.getString?.('elemento') || ANY;
  const zone = i.options?.getString?.('regiao') || ANY;
  const q = i.options?.getString?.('primal');
  if (q) {
    const id = SPECIES[q] ? q : ORDER.find(x => SPECIES[x].name.toLowerCase() === q.toLowerCase());
    if (!id) throw new UserError(`Não encontrei **${q}** no Índex.`, { icon: 'busca' });
    return detailView(i, id, { type, zone });
  }
  return listView(i, { type, zone });
}

async function autocomplete(i) {
  const q = String(i.options.getFocused() || '').toLowerCase();
  const hits = ORDER.filter(id => !q || SPECIES[id].name.toLowerCase().includes(q) || String(SPECIES[id].num) === q).slice(0, 25);
  return i.respond(hits.map(id => ({ name: `#${pad(SPECIES[id].num)} ${SPECIES[id].name}`, value: id })));
}

async function component(i, { action, args }) {
  switch (action) {
    case 'list': return listView(i, { type: norm(args[0]), zone: norm(args[1]), page: args[2] });
    case 'ft': return listView(i, { type: norm(i.values?.[0]), zone: norm(args[0]) });
    case 'fz': return listView(i, { type: norm(args[0]), zone: norm(i.values?.[0]) });
    case 'pick': return detailView(i, i.values?.[0], { type: norm(args[0]), zone: norm(args[1]) });
    case 'v': return detailView(i, args[0], { type: norm(args[1]), zone: norm(args[2]), tab: args[3] === 'moves' ? 'moves' : 'info' });
  }
}

module.exports = { ns: 'ix', commands: [{ data: command, run, autocomplete, ephemeral: true }], component, listView, detailView };
