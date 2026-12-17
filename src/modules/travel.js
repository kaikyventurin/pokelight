'use strict';
// Viajar entre regiões. A próxima região é liberada ao vencer a Liga da anterior. Na primeira visita o
// treinador recomeça do zero (novo inicial, sem moedas nem insígnias); o progresso da região que ficou para
// trás fica guardado e volta inteiro quando ele retorna.
const { SPECIES, ORDER } = require('../data/species');
const { REGION_LIST, REGIONS } = require('../data/world');
const ui = require('../util/v2');
const { e } = require('../util/emojis');
const { fmt } = require('../util/format');
const { UserError } = require('../util/errors');
const trainers = require('../services/trainers');
const regions = require('../services/regions');
const { log } = require('../services/logger');

const speciesIn = id => ORDER.filter(s => SPECIES[s].region === id).length;

async function home(i) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const cur = regions.current(t);
  const rows = REGION_LIST.map(r => {
    const s = regions.saveOf(t, r.id);
    const here = r.id === cur;
    const open = regions.unlocked(t, r.id);
    const status = here ? `${e('sim')} você está aqui`
      : !open ? `${e('cadeado')} vença a Liga de ${REGIONS[r.requires].short} para liberar`
        : s.started ? `${e('mapa')} progresso guardado` : `${e('broto')} nunca visitada: você recomeça do zero`;
    const progress = s.started ? `${s.badges?.length || 0}/8 insígnias${s.leagueWins ? ` • ${e('coroa')} campeão ${s.leagueWins}×` : ''} • ${fmt(s.money || 0)} moedas` : `${speciesIn(r.id)} espécies para descobrir`;
    const button = here || !open ? ui.btn(`rg:go:${uid}:${r.id}`, here ? 'Aqui' : 'Bloqueada', { icon: here ? 'sim' : 'cadeado', disabled: true })
      : ui.btn(`rg:${s.started ? 'go' : 'ask'}:${uid}:${r.id}`, s.started ? 'Viajar' : 'Começar', { style: 'primary', icon: 'mapa' });
    return ui.item([`**${r.name}**`, `-# ${r.desc}`, `-# ${status} • ${progress}`], button);
  });
  return ui.send(i, ui.view(ui.container(
    ui.hero('mapa', 'Viajar entre regiões', `Você está em ${REGIONS[cur].name}`),
    ui.text(`-# Cada região tem moedas, itens, insígnias, Liga, Torre e primais próprios. Códex, conquistas, missões e nível de treinador valem para todas.`),
    ui.sep(),
    ...rows,
    ui.sep(),
    ui.row(ui.btn(`m:home:${uid}`, 'Voltar', { icon: 'home' }))
  )));
}

// Confirmação antes de começar uma região nova
async function ask(i, to) {
  const t = await trainers.requireTrainer(i);
  const uid = i.user.id;
  const r = REGIONS[to];
  if (!r || !regions.unlocked(t, to)) throw new UserError('Essa região ainda está bloqueada.', { icon: 'cadeado' });
  return ui.send(i, ui.view(ui.container(
    ui.hero('mapa', `Começar em ${r.name}?`, 'Uma jornada nova, do zero'),
    ui.text([
      `${e('broto')} Você escolhe um **primal inicial novo** e começa na primeira cidade, sem insígnias.`,
      `${e('moedas')} Moedas e itens recomeçam (você ganha o kit inicial de novo).`,
      `${e('caixa')} Seus primais, moedas, itens e insígnias de **${REGIONS[regions.current(t)].name}** ficam **guardados**. Para voltar, use **Viajar** de novo.`,
      `${e('codex')} Códex, conquistas, missões e nível de treinador continuam os mesmos.`
    ].join('\n')),
    ui.sep(),
    ui.row(
      ui.btn(`rg:go:${uid}:${to}`, `Ir para ${r.short}`, { style: 'success', icon: 'mapa' }),
      ui.btn(`rg:home:${uid}`, 'Agora não', { icon: 'voltar' })
    )
  )));
}

async function go(i, to, client) {
  const t = await trainers.requireTrainer(i);
  const { from, fresh } = await regions.travel(t, to);
  log(client, i.guildId, 'conta', 'Viagem', [`${e('mapa')} <@${t.userId}> viajou de **${REGIONS[from].name}** para **${REGIONS[to].name}**${fresh ? ' (primeira visita)' : ''}.`]);
  if (fresh || !t.starterId) return require('./start').regionWelcome(i, t);
  return require('./menu').home(i);
}

async function component(i, { action, args }, client) {
  if (action === 'home') return home(i);
  if (action === 'ask') return ask(i, args[0]);
  if (action === 'go') return go(i, args[0], client);
}

module.exports = { ns: 'rg', component, home };
