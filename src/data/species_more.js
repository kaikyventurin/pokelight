'use strict';
// Linhas evolutivas adicionadas ao Códex (além das linhas originais de species.js).
// Cada linha define só o essencial; os atributos saem do papel (role) e do total de pontos de cada estágio,
// com uma pequena variação por espécie. O habitat coloca a forma base na zona indicada e as formas
// evoluídas (por nível) na primeira zona cujo nível alcança a evolução.

const slug = name => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// pesos de cada atributo [PV, Atq, Def, AtqE, DefE, Vel]
const ROLES = {
  bal: [1, 1, 1, 1, 1, 1],
  atk: [1, 1.38, 0.95, 0.68, 0.85, 1.14],
  spa: [0.95, 0.66, 0.85, 1.42, 1.06, 1.06],
  tank: [1.22, 1.02, 1.45, 0.66, 1.0, 0.65],
  wall: [1.12, 0.7, 1.12, 0.96, 1.45, 0.65],
  fast: [0.85, 1.12, 0.75, 1.1, 0.8, 1.38],
  bruiser: [1.32, 1.32, 1.05, 0.58, 0.85, 0.88],
  mystic: [0.92, 0.62, 0.9, 1.3, 1.36, 0.9]
};
const YIELD = { bal: 'hp', atk: 'atk', spa: 'spa', tank: 'def', wall: 'spd', fast: 'spe', bruiser: 'atk', mystic: 'spd' };
const BST = { 3: [305, 410, 530], 2: [330, 495], 1: [480] };
const PSEUDO = [300, 420, 600];

function hash(s) { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function statsFor(role, bst, id) {
  const w = ROLES[role];
  const sum = w.reduce((a, b) => a + b, 0);
  const h = hash(id);
  return w.map((x, k) => Math.max(15, Math.round((bst * x) / sum + (((h >> (k * 3)) % 9) - 4))));
}

// Monta a função L, que registra uma linha evolutiva inteira
function makeL(S, addHabitat, defaults = {}) {
  // L(zona, papel, grupo de ovo, evoluções, estágios, opções)
  // evoluções: número = nível; 'item:<id>' = cristal; 'trade' = troca
  return function L(zone, role, egg, evo, stages, opts = {}) {
    opts = { ...defaults, ...opts };
    const n = stages.length;
    const bst = opts.bst || (opts.pseudo ? PSEUDO : BST[n]);
    const rar = opts.rarity || (opts.pseudo ? ['raro', 'epico', 'epico'] : n === 3 ? ['comum', 'incomum', 'raro'] : n === 2 ? ['comum', 'incomum'] : ['raro']);
    const growth = opts.growth || (opts.pseudo ? 'lento' : n === 3 ? 'medio_lento' : 'medio');
    stages.forEach(([name, emoji, types, desc], k) => {
      const id = slug(name);
      const next = stages[k + 1] ? slug(stages[k + 1][0]) : null;
      let ev = null;
      if (next) {
        const s = evo[k];
        ev = typeof s === 'number' ? { to: next, level: s } : s === 'trade' ? { to: next, trade: true } : { to: next, item: String(s).replace('item:', '') };
      }
      S(id, name, emoji, types, statsFor(role, bst[k], id), {
        rarity: rar[k], evo: ev, egg, growth, female: opts.female, desc, region: opts.region,
        starter: !!opts.starter && k === 0,
        yield: { [YIELD[role]]: Math.min(3, k + 1 + (n === 1 ? 1 : 0)) }
      });
      if (opts.noWild && k === 0 && !opts.wild) return;
      if (k === 0) addHabitat(zone, id);
      else if (k === 1 && typeof evo[0] === 'number' && n === 3) addHabitat(zone, id, evo[0] + 4);
      else if (k === 1 && typeof evo[0] === 'number' && n === 2 && evo[0] <= 34) addHabitat(zone, id, evo[0] + 6);
    });
  };
}

// HABITAT: [zona de origem, espécie, nível mínimo] — o world.js escolhe a zona final
// (a de origem, ou a primeira a partir dela cujo nível alcança o mínimo)
function register(S) {
  const HABITAT = [];
  const addHabitat = (zone, id, need = 0) => HABITAT.push([zone, id, need]);
  const L = makeL(S, addHabitat);

  // ── Linhas de três estágios ───────────────────────────────
  L('floresta', 'spa', 'voo', [17, 35], [
    ['Corujito', '🦉', ['mente', 'vento'], 'Gira a cabeça quase por inteiro para não perder nada da conversa.'],
    ['Penumbruja', '🦉', ['mente', 'sombra'], 'Caça no crepúsculo guiada por sonhos que ainda não aconteceram.'],
    ['Sabiorujo', '🦉', ['mente', 'sombra'], 'Diz a lenda que guarda as respostas de todas as perguntas feitas à lua.']
  ]);
  L('floresta', 'atk', 'inseto', [12, 30], [
    ['Teceli', '🕷️', ['toxina'], 'Tece teias tão finas que só aparecem com o orvalho da manhã.'],
    ['Fiandeira', '🕷️', ['toxina', 'sombra'], 'Prende presas com fios mais resistentes que corda de navio.'],
    ['Tecelúgubre', '🕸️', ['toxina', 'sombra'], 'Suas teias formam labirintos inteiros onde viajantes se perdem por dias.']
  ]);
  L('cavernas', 'spa', 'mineral', [20, 40], [
    ['Quartzito', '🔮', ['mente', 'terra'], 'Um cristal que vibra baixinho quando alguém mente perto dele.'],
    ['Geodélio', '🔮', ['mente', 'terra'], 'Por dentro da casca de pedra guarda um céu de cristais roxos.'],
    ['Ametistor', '🔮', ['mente', 'luz'], 'Concentra a luz da caverna num feixe capaz de cortar granito.']
  ], { female: null });
  L('cavernas', 'tank', 'mineral', [22, 40], [
    ['Lingotim', '🧱', ['metal'], 'Nasce do minério derretido que esfriou no fundo das minas.'],
    ['Bigornado', '🧱', ['metal', 'terra'], 'Ferreiros batem nas suas costas para afiar ferramentas.'],
    ['Forjolosso', '🤖', ['metal', 'bruto'], 'Um gigante de aço com uma fornalha acesa no peito.']
  ], { female: null });
  L('costa', 'tank', 'agua', [20, 42], [
    ['Cascudim', '🐢', ['mare'], 'Nasce na areia e corre para o mar guiado pela luz da lua.'],
    ['Tartarugão', '🐢', ['mare', 'terra'], 'Pode prender a respiração por um dia inteiro no fundo do recife.'],
    ['Ilhaturga', '🏝️', ['terra', 'mare'], 'Tão grande que palmeiras crescem no casco. Marinheiros a confundem com ilhas.']
  ]);
  L('costa', 'atk', 'agua', [20, 40], [
    ['Tubarim', '🦈', ['mare'], 'Ainda pequeno, mas já sente uma gota de comida a quilômetros.'],
    ['Barbatrom', '🦈', ['mare', 'sombra'], 'Sua barbatana cortando a água é o último aviso antes do ataque.'],
    ['Mandibrava', '🦈', ['mare', 'bruto'], 'Uma mordida sua parte cascos de navio. Respeita apenas os mais fortes.']
  ]);
  L('vulcao', 'fast', 'campo', [24, 40], [
    ['Potrasa', '🐴', ['chama'], 'A crina solta faíscas quando ele galopa feliz.'],
    ['Galopira', '🐎', ['chama'], 'Corre sobre a lava sem queimar os cascos.'],
    ['Corcelume', '🦄', ['chama', 'luz'], 'Seu chifre de fogo ilumina o caminho de quem se perde à noite.']
  ]);
  L('vulcao', 'atk', 'voo', [16, 36], [
    ['Pintasa', '🐣', ['chama'], 'Pia tão alto que acende pequenas fagulhas no ar.'],
    ['Galobrasa', '🐓', ['chama', 'bruto'], 'Canta ao nascer do sol e a crista pega fogo de orgulho.'],
    ['Fenixgalo', '🐓', ['chama', 'bruto'], 'Lutador incansável que renasce mais forte a cada derrota.']
  ]);
  L('pico', 'bal', 'agua', [18, 38], [
    ['Pinguinho', '🐧', ['gelo'], 'Escorrega de barriga pelas encostas como se fosse um tobogã.'],
    ['Pinguerreiro', '🐧', ['gelo', 'bruto'], 'Defende o ninho com golpes de nadadeira que racham o gelo.'],
    ['Imperalto', '🐧', ['gelo', 'mare'], 'Lidera colônias de milhares e mergulha mais fundo que qualquer outro.']
  ]);
  L('pico', 'bruiser', 'campo', [24, 42], [
    ['Ursinevo', '🐻‍❄️', ['gelo'], 'Dorme abraçado à neve fresca e ronca como um trovão abafado.'],
    ['Ursoborrasca', '🐻‍❄️', ['gelo', 'bruto'], 'Pesca rompendo o gelo do lago com um único tapa.'],
    ['Glaciurso', '🐻‍❄️', ['gelo', 'bruto'], 'Sua pelagem é feita de geada viva. Onde pisa, o chão congela.']
  ]);
  L('ruinas', 'spa', 'amorfo', [22, 40], [
    ['Lanternim', '🏮', ['espectro', 'chama'], 'Uma lanterna esquecida que acendeu sozinha numa noite de festa.'],
    ['Candelabrume', '🏮', ['espectro', 'chama'], 'Suas velas brilham mais forte perto de quem está com medo.'],
    ['Fátuomor', '🏮', ['espectro', 'chama'], 'Seu fogo-fátuo atrai viajantes para o fundo das ruínas.']
  ], { female: null });
  L('ruinas', 'tank', 'mineral', [25, 42], [
    ['Armadurinha', '🛡️', ['metal', 'espectro'], 'Um elmo vazio que anda pelos corredores procurando seu cavaleiro.'],
    ['Cavalassombro', '🛡️', ['metal', 'espectro'], 'Ainda faz a ronda do castelo como fazia há mil anos.'],
    ['Sentinécrio', '⚔️', ['metal', 'espectro'], 'Jurou proteger o templo para sempre e nunca quebrou o juramento.']
  ], { female: null });
  L('ceu', 'spa', 'amorfo', [22, 40], [
    ['Nimbelo', '☁️', ['vento'], 'Uma nuvenzinha que chora garoa quando fica sozinha.'],
    ['Cumulão', '⛅', ['vento', 'mare'], 'Cresce até cobrir o sol quando está de mau humor.'],
    ['Tempestálio', '⛈️', ['vento', 'raio'], 'Carrega uma tempestade inteira dentro de si. Seu trovão se ouve a léguas.']
  ], { female: null });
  L('ceu', 'atk', 'voo', [24, 44], [
    ['Grifinho', '🦅', ['vento', 'bruto'], 'Metade ave, metade felino. Rosna e pia ao mesmo tempo.'],
    ['Grifalco', '🦅', ['vento', 'bruto'], 'Protege ninhos nas ilhas flutuantes com garras afiadas.'],
    ['Grifimperador', '🦅', ['vento', 'metal'], 'Suas penas de aço refletem os raios das tempestades.']
  ]);
  L('santuario', 'atk', 'dragao', [30, 52], [
    ['Dracolito', '🦎', ['draco', 'terra'], 'Nasce de ovos de pedra enterrados há séculos no santuário.'],
    ['Escamarte', '🐊', ['draco', 'terra'], 'Afia as garras nas paredes das cavernas até soltarem faíscas.'],
    ['Cataclyx', '🦕', ['draco', 'terra'], 'Quando ruge, a terra treme por quilômetros. É temido até por lendas.']
  ], { pseudo: true });
  L('santuario', 'spa', 'amorfo', [32, 55], [
    ['Astrelim', '⭐', ['mente', 'luz'], 'Caiu do céu numa chuva de estrelas e ainda brilha à noite.'],
    ['Constelar', '🌟', ['mente', 'luz'], 'Desenha constelações no ar para se comunicar.'],
    ['Galaxion', '🌠', ['mente', 'espectro'], 'Carrega uma galáxia inteira no corpo. Olhar para ele é como olhar o infinito.']
  ], { pseudo: true, female: null });
  L('ruinas', 'atk', 'mineral', [30, 50], [
    ['Lâminho', '🗡️', ['metal', 'sombra'], 'Uma pequena lâmina viva que se esconde nas bainhas abandonadas.'],
    ['Espadaço', '🗡️', ['metal', 'sombra'], 'Corta o vento ao se mover. Treina sozinho nas ruínas à noite.'],
    ['Katanyx', '⚔️', ['metal', 'sombra'], 'Mestre do corte perfeito: dizem que divide a chuva antes de cair.']
  ], { pseudo: true, female: null });
  L('campos', 'bal', 'campo', [15, 30], [
    ['Ovelim', '🐑', ['neutro', 'raio'], 'A lã acumula estática: abraçá-lo deixa o cabelo em pé.'],
    ['Lanúvem', '🐑', ['raio'], 'Sua lã fofa solta pequenos relâmpagos quando chove.'],
    ['Carneirtrovão', '🐏', ['raio', 'bruto'], 'Investe com os chifres carregados como um raio caindo.']
  ]);
  L('floresta', 'atk', 'inseto', [18, 36], [
    ['Besourinho', '🪲', ['flora', 'bruto'], 'Carrega folhas cinquenta vezes maiores que ele.'],
    ['Rinobesouro', '🪲', ['flora', 'bruto'], 'Duela com rivais usando o chifre como alavanca.'],
    ['Hercúleo', '🪲', ['bruto', 'metal'], 'O inseto mais forte de Primalis. Ergue troncos inteiros.']
  ]);
  L('cavernas', 'spa', 'agua', [22, 40], [
    ['Enguilim', '🐍', ['raio', 'mare'], 'Ilumina os lagos subterrâneos com pequenas descargas.'],
    ['Choquenguia', '🐍', ['raio', 'mare'], 'Paralisa presas com choques que fazem a água borbulhar.'],
    ['Voltenguia', '🐍', ['raio', 'draco'], 'Rainha dos rios escuros. Seu brilho azul revela tesouros escondidos.']
  ]);
  L('ruinas', 'fast', 'voo', [18, 36], [
    ['Corvinho', '🪶', ['sombra', 'vento'], 'Coleciona objetos brilhantes e esconde no ninho.'],
    ['Agourel', '🪶', ['sombra', 'vento'], 'Seu grasnado ecoa pelas ruínas antes das tempestades.'],
    ['Corvoráculo', '🪶', ['sombra', 'mente'], 'Dizem que vê o futuro e só conta a quem lhe oferece algo brilhante.']
  ]);
  L('ceu', 'atk', 'humanoide', [20, 38], [
    ['Saguinzinho', '🐒', ['raio'], 'Pula entre os para-raios das ilhas flutuantes por diversão.'],
    ['Macaraio', '🐒', ['raio', 'bruto'], 'Bate no peito e solta faíscas para intimidar os rivais.'],
    ['Orangtrovão', '🦍', ['raio', 'bruto'], 'Seus punhos caem como trovões. Lidera bandos pelas nuvens.']
  ]);
  L('santuario', 'mystic', 'voo', [22, 42], [
    ['Penugem', '🕊️', ['luz', 'vento'], 'Pousa no ombro de quem está triste e canta até passar.'],
    ['Alvorada', '🕊️', ['luz', 'vento'], 'Só voa ao amanhecer, quando suas penas ficam douradas.'],
    ['Serafínio', '🕊️', ['luz', 'vento'], 'Seis asas de luz e um canto que cura feridas antigas.']
  ]);

  // ── Linhas de dois estágios ───────────────────────────────
  L('santuario', 'bal', 'campo', [45], [
    ['Corniluz', '🦄', ['luz', 'chama'], 'Nasce onde um raio de sol toca a grama do santuário.'],
    ['Kirinarca', '🦄', ['luz', 'chama'], 'Caminha sobre as nuvens e só aparece para os de coração puro.']
  ], { rarity: ['raro', 'epico'] });

  return HABITAT;
}

module.exports = { register, makeL, slug, statsFor };
