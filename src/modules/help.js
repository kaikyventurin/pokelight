'use strict';
// Guia do jogo por seções (Central → Como jogar).
const ui = require('../util/v2');
const { e } = require('../util/emojis');

const SECTIONS = {
  inicio: ['broto', 'Primeiros passos', [
    '**/jogar** (ou **p!jogar**) é a porta de entrada: na primeira vez você escolhe seu primal inicial e recebe itens para começar.',
    'Depois disso, o mesmo comando abre a **central do treinador**, com um botão para cada sistema do jogo.',
    '**/perfil** (ou **p!perfil @alguém**) — seu nível de treinador, dinheiro, capturas, equipe, conquistas e missões. **/ping** mostra a latência do bot.',
    '**/index** — dados de todos os primais: linha evolutiva e níveis, golpes, elementos, fraquezas, vantagens e onde aparecem. Filtre por elemento e por região (juntos ou separados).',
    '**Missões** — 3 diárias e 1 semanal, com moedas, itens e XP de treinador. **Conquistas** têm vários níveis e também dão prêmios.',
    '**Diário** — recompensa diária; manter a sequência por 7 dias rende prêmios maiores.',
    'Tudo acontece por botões e menus, e as imagens se atualizam a cada ação.'
  ]],
  primais: ['pata', 'Primais e cuidados', [
    '**Cuidar** — ficha completa: atributos, golpes, humor, fome, energia, felicidade e saúde.',
    'Fome e felicidade **caem com o tempo**. Alimente, dê carinho, banho e deixe dormir para recuperar energia.',
    'Primais felizes ganham **mais XP**, treinam melhor e podem **aguentar um golpe fatal** por você. Famintos rendem menos.',
    '**Treinar** dá XP e pontos de treino no atributo escolhido. Saúde baixa? Use um **Remédio Herbal**.',
    '**Equipe** organiza os 6 que lutam; a **Caixa** guarda o resto. O **Centro de Cura** recupera PV, PP e estados de graça.'
  ]],
  aventura: ['mapa', 'Exploração e expedições', [
    '**Cidades** — sua cidade depende das insígnias: Vila Pedregal (primais até o Nv. 15), Porto Maresia (22), Centelha (29), Verdelume (35), Forte Bigorna (41), Vale Sussurro (47), Brasárdea (53), Glacéria (59) e Cume da Liga (68; 90 para campeões).',
    'Só se avança de cidade vencendo o **ginásio** dela. Acima do limite, os primais sobem treinando e batalhando, até o **nível 120**.',
    '**Explorar** — zonas com primais selvagens, treinadores, itens e moedas. Novas zonas abrem com insígnias.',
    '**Expedição** — envie um primal para caçar: volta na hora com moedas, XP, comidas e itens raros (recarga por primal).',
    'Nos canais de aparição, primais selvagens surgem sozinhos: **Batalhar** para enfraquecer e capturar, ou **Lançar cápsula** direto (1 tentativa).'
  ]],
  regioes: ['mapa', 'Regiões', [
    '**Duas regiões**: o **Continente de Primalis** e o **Arquipélago de Solmar**, cada uma com 9 cidades, 9 zonas, 8 ginásios, a própria Liga e primais que só vivem nela.',
    'Vencer a **Liga do Continente** libera o arquipélago. Em **Mais sistemas → Viajar entre regiões**, você começa lá **do zero**: novo inicial, sem insígnias, moedas ou itens.',
    'O progresso da região que ficou para trás (primais, moedas, itens, insígnias, Torre e criadouro) fica **guardado** e volta inteiro quando você viajar de volta.',
    '**Códex, conquistas, missões e nível de treinador** valem para todas as regiões: insígnias e Ligas de todas elas contam para o seu nível.'
  ]],
  batalha: ['batalha', 'Batalhas', [
    'Use os **golpes** (verde = super eficaz), a **mochila**, **troque** de primal ou **capture** selvagens.',
    'Elementos têm vantagens: Chama vence Flora, Maré vence Chama, Raio vence Maré e Vento... confira no **Códex**.',
    'Estados: queimado, envenenado, paralisado, adormecido, congelado e confuso. Estados aumentam a chance de captura!',
    '**Ginásios** — um por cidade, em ordem; cada um dá uma insígnia e leva você à próxima cidade. **Liga** — 4 Elites e o Campeão, sem perder nenhuma.',
    '**Desafiar** — escolha um treinador para uma batalha PvP com ações secretas e níveis normalizados (configurável).'
  ]],
  torre: ['castelo', 'Torre Primal', [
    '**Torre** — andares com treinadores cada vez mais fortes: mais primais e níveis mais altos a cada andar.',
    'Vencer sobe um andar. **Uma derrota (ou desistência) recomeça do andar 1**, mas o seu recorde fica guardado.',
    'Bater um recorde dá XP de treinador; a cada **5 andares** há um prêmio extra e a cada **10** um **Guardião** com recompensas maiores.',
    'Dá para curar a equipe entre os andares. Os recordes do servidor ficam em **Recordes da Torre**, e a conquista **Alpinista** acompanha sua escalada.'
  ]],
  social: ['grupo', 'Trocas, criadouro e perfil', [
    '**Trocar** — escolha um treinador e troque primais e moedas com segurança. Algumas espécies **evoluem ao serem trocadas**.',
    '**Criadouro** — deixe um macho e uma fêmea do mesmo grupo de ovo para conseguir ovos com genes herdados.',
    '**Perfil** — abas de Resumo, Equipe, Conquistas e Missões, além de personalizar pele, cabelo, roupa, acessório, tema e título. **Ver treinador** mostra o perfil de outra pessoa.',
    'O **nível de treinador** sobe com tudo o que você faz: capturas, vitórias, expedições, cuidados, evoluções, insígnias, Códex, missões e conquistas.',
    'No **Perfil** também dá para **excluir a conta** e recomeçar do zero.'
  ]],
  itens: ['mochila', 'Itens e loja', [
    '**Loja** — compre cápsulas, poções, comidas e cristais. **Vender** devolve metade do preço.',
    '**Mochila** — use itens nos primais: comidas, curas, **cristais de evolução**, Fruto Ancestral (+1 nível), Essência Genética e mais.',
    '**Mercador Viajante** (em **Mais sistemas**) — 4 ofertas novas por dia: itens com desconto e um item raro que a loja não vende. Cada oferta tem estoque por jogador.',
    '**Códex** — registre espécies e colete recompensas a cada marco de capturas.'
  ]]
};

function view(i, key = 'inicio') {
  const [icon, title, lines] = SECTIONS[key] || SECTIONS.inicio;
  const uid = i.user.id;
  return ui.send(i, ui.view(ui.container(
    ui.hero('ajuda', 'Guia de Primalis', 'Um RPG de criaturas elementais'),
    ui.text(`### ${e(icon)} ${title}\n${lines.map(l => `${e('brilhinho')} ${l}`).join('\n')}`),
    ui.sep(),
    ui.select(`h:sec:${uid}`, 'Escolha um assunto', Object.entries(SECTIONS).map(([k, [ic, t]]) => ({ label: t, value: k, icon: ic, default: k === key }))),
    ui.row(ui.btn(`m:home:${uid}`, 'Abrir menu', { style: 'primary', icon: 'home' }))
  ), { ephemeral: true }));
}

async function component(i, { action }) {
  if (action === 'home') return view(i);
  if (action === 'sec') return view(i, i.values?.[0]);
}

module.exports = { ns: 'h', component };
