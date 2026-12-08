'use strict';
// Códex (pela central do /jogar) — enciclopédia de espécies, onde encontrar cada uma e recompensas por progresso.
const { SPECIES, ORDER, RARITY, PREVO, findSpecies } = require('../data/species');
const { TYPES } = require('../data/types');
const { ITEMS } = require('../data/items');
const { ZONES } = require('../data/world');
const cards = require('../render/cards');
const ui = require('../util/v2');
const { e, typeE, itemE } = require('../util/emojis');
const { fmt } = require('../util/format');
const { UserError } = require('../util/errors');
const { getConfig, artMap } = require('../services/guilds');
const trainers = require('../services/trainers');
const { menuBtn } = require('./common');

const PER_PAGE = 20;
const MILESTONES = [
  { at: 5, money: 2000, items: [['super_capsula', 5]] },
  { at: 15, money: 5000, items: [['ultra_capsula', 5], ['ensopado', 3]] },
  { at: 30, money: 12000, items: [['ultra_capsula', 10], ['essencia_genetica', 1]] },
  { at: 50, money: 25000, items: [['fruto_ancestral', 3], ['pergaminho_temperamento', 1]] },
  { at: 68, money: 60000, items: [['capsula_mestra', 1], ['ovo_misterioso', 2]] },
  { at: 100, money: 90000, items: [['fruto_ancestral', 5], ['ovo_misterioso', 2]] },
  { at: 150, money: 140000, items: [['capsula_mestra', 1], ['essencia_genetica', 3]] },
  { at: 200, money: 200000, items: [['capsula_mestra', 2], ['pergaminho_temperamento', 3]] },
  { at: 250, money: 300000, items: [['capsula_mestra', 3], ['ovo_misterioso', 5]] },
  { at: 300, money: 500000, items: [['capsula_mestra', 5], ['fruto_ancestral', 10]] }
];

function chain(id) {
  let base = id; while (PREVO[base]) base = PREVO[base];
  const out = [base];
  let cur = SPECIES[base];
  while (cur?.evo) { out.push(cur.evo.to); cur = SPECIES[cur.evo.to]; }
  return out;
}

async function home(i, page = 0, notice) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const pages = Math.ceil(ORDER.length / PER_PAGE);
  page = Math.max(0, Math.min(pages - 1, Number(page) || 0));
  const slice = ORDER.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  const lines = slice.map(id => {
    const sp = SPECIES[id];
    const caught = t.codex.caught.includes(id); const seen = t.codex.seen.includes(id);
    return `\`#${String(sp.num).padStart(3, '0')}\` ${caught ? e('capsula') : seen ? e('olho') : e('ajuda')} ${seen ? `**${sp.name}** ${sp.types.map(x => typeE(x)).join('')}` : '???'}`;
  });
  const claimable = MILESTONES.filter(m => t.codex.caught.length >= m.at && !t.codexRewards.includes(m.at));
  return ui.send(i, ui.view(ui.container(
    ui.hero('codex', 'Códex Primal', `${t.codex.caught.length} capturados • ${t.codex.seen.length} vistos • ${ORDER.length} espécies`),
    notice ? ui.text(notice) : null,
    ui.text(lines.join('\n')),
    ui.sep(),
    ui.select(`cx:view:${uid}`, 'Abrir o registro de uma espécie', slice.map(id => {
      const sp = SPECIES[id]; const seen = t.codex.seen.includes(id);
      return { label: `#${String(sp.num).padStart(3, '0')} ${seen ? sp.name : '???'}`, value: id, description: seen ? `${sp.types.map(x => TYPES[x].name).join(' / ')} • ${RARITY[sp.rarity].name}` : 'Ainda não encontrado', icon: t.codex.caught.includes(id) ? 'capsula' : seen ? 'olho' : 'ajuda' };
    })),
    ui.select(`cx:page:${uid}`, `Página ${page + 1} de ${pages}`, Array.from({ length: pages }, (_, n) => {
      const ids = ORDER.slice(n * PER_PAGE, (n + 1) * PER_PAGE);
      const got = ids.filter(id => t.codex.caught.includes(id)).length;
      return { label: `#${String(n * PER_PAGE + 1).padStart(3, '0')} a #${String(n * PER_PAGE + ids.length).padStart(3, '0')}`, value: String(n), description: `${got}/${ids.length} capturados`, icon: got === ids.length ? 'sim' : 'codex', default: n === page };
    })),
    ui.row(
      ui.btn(`cx:home:${uid}:${page - 1}`, 'Anterior', { icon: 'ant', disabled: page <= 0 }),
      ui.btn(`cx:home:${uid}:${page + 1}`, 'Próxima', { icon: 'prox', disabled: page >= pages - 1 }),
      ui.btn(`cx:rewards:${uid}`, claimable.length ? `Recompensas (${claimable.length})` : 'Recompensas', { style: claimable.length ? 'success' : 'secondary', icon: 'premio' }),
      menuBtn(uid)
    )
  )));
}

async function viewPayload(i, id, { ephemeral = false } = {}) {
  const t = await trainers.requireTrainer(i);
  const cfg = await getConfig(i.guildId);
  const sp = SPECIES[id] || findSpecies(id);
  if (!sp) throw new UserError('Espécie não encontrada.', { icon: 'busca' });
  const seen = t.codex.seen.includes(sp.id); const caught = t.codex.caught.includes(sp.id);
  const img = await cards.codexCard(sp.id, { seen, caught, art: artMap(cfg)[sp.id] });
  const uid = i.user.id;
  const zones = ZONES.filter(z => z.species.includes(sp.id)).map(z => z.name);
  const evo = chain(sp.id).map(x => (t.codex.seen.includes(x) ? SPECIES[x].name : '???')).join(' → ');
  const page = Math.floor(ORDER.indexOf(sp.id) / PER_PAGE);
  return ui.view(ui.container(
    ui.hero('codex', seen ? sp.name : 'Espécie desconhecida', `#${String(sp.num).padStart(3, '0')}${seen ? ` • ${RARITY[sp.rarity].name}` : ''}`),
    ui.gallery('codex.png'),
    seen ? ui.text([
      `${sp.types.map(x => `${typeE(x)} ${TYPES[x].name}`).join('  ')}  •  ${e(`r_${sp.rarity}`)} ${RARITY[sp.rarity].name}`,
      `${e('mapa')} Onde encontrar: ${zones.length ? zones.join(', ') : sp.starter ? 'Primal inicial (ou ovos)' : 'Evolução ou ovos'}`,
      `${e('magia')} Linha evolutiva: ${evo}`,
      sp.evo?.item ? `${itemE(sp.evo.item)} Evolui com **${ITEMS[sp.evo.item].name}**` : sp.evo?.trade ? `${e('troca')} Evolui ao ser **trocado** com outro treinador` : null
    ].filter(Boolean).join('\n')) : ui.text(`${e('ajuda')} Encontre este primal explorando para registrar suas informações.`),
    ephemeral ? null : ui.row(ui.btn(`cx:home:${uid}:${page}`, 'Voltar ao Códex', { icon: 'voltar' }), menuBtn(uid))
  ), { files: [ui.file(img, 'codex.png')], ephemeral });
}
const view = async (i, id) => ui.send(i, await viewPayload(i, id));

async function rewards(i, claim = false) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const n = t.codex.caught.length;
  let notice = null;
  if (claim) {
    const got = MILESTONES.filter(m => n >= m.at && !t.codexRewards.includes(m.at));
    if (!got.length) throw new UserError('Não há recompensas para coletar agora.', { icon: 'premio' });
    for (const m of got) { trainers.addMoney(t, m.money); for (const [id, q] of m.items) trainers.addItem(t, id, q); t.codexRewards.push(m.at); }
    await t.save();
    notice = `${e('premio')} Você coletou ${got.length} recompensa(s) do Códex!`;
  }
  const lines = MILESTONES.map(m => {
    const done = t.codexRewards.includes(m.at); const ready = n >= m.at && !done;
    return `${e(done ? 'sim' : ready ? 'premio' : 'cadeado')} **${m.at} espécies** — ${fmt(m.money)} moedas, ${m.items.map(([id, q]) => `${q}× ${ITEMS[id].name}`).join(', ')}${done ? ' • coletada' : ready ? ' • **pronta!**' : ''}`;
  });
  return ui.send(i, ui.view(ui.container(
    ui.hero('premio', 'Recompensas do Códex', `${n} espécies capturadas`),
    notice ? ui.text(notice) : null,
    ui.text(lines.join('\n')),
    ui.row(ui.btn(`cx:claim:${uid}`, 'Coletar', { style: 'success', icon: 'diario', disabled: !MILESTONES.some(m => n >= m.at && !t.codexRewards.includes(m.at)) }), ui.btn(`cx:home:${uid}:0`, 'Códex', { icon: 'codex' }), menuBtn(uid))
  )));
}


async function component(i, { action, args }) {
  switch (action) {
    case 'home': return home(i, args[0]);
    case 'page': return home(i, i.values?.[0]);
    case 'view': return view(i, i.values?.[0] || args[0]);
    case 'rewards': return rewards(i);
    case 'claim': return rewards(i, true);
  }
}

module.exports = { ns: 'cx', component, view, viewPayload };
