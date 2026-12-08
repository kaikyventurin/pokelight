'use strict';
// Linhas evolutivas, espécies únicas e lendários adicionados ao Códex (das 74ª à 300ª espécie).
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

// HABITAT: [zona de origem, espécie, nível mínimo] — o world.js escolhe a zona final
// (a de origem, ou a primeira a partir dela cujo nível alcança o mínimo)
function register(S) {
  const HABITAT = [];
  const addHabitat = (zone, id, need = 0) => HABITAT.push([zone, id, need]);

  // L(zona, papel, grupo de ovo, evoluções, estágios, opções)
  // evoluções: número = nível; 'item:<id>' = cristal; 'trade' = troca
  function L(zone, role, egg, evo, stages, opts = {}) {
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
        rarity: rar[k], evo: ev, egg, growth, female: opts.female, desc,
        yield: { [YIELD[role]]: Math.min(3, k + 1 + (n === 1 ? 1 : 0)) }
      });
      if (k === 0) addHabitat(zone, id);
      else if (k === 1 && typeof evo[0] === 'number' && n === 3) addHabitat(zone, id, evo[0] + 4);
      else if (k === 1 && typeof evo[0] === 'number' && n === 2 && evo[0] <= 34) addHabitat(zone, id, evo[0] + 6);
    });
  }

  // ── Linhas de três estágios ───────────────────────────────
  L('campos', 'fast', 'campo', [14, 30], [
    ['Pulim', '🐇', ['neutro'], 'Coelhinho saltitante que some no capim alto num piscar de olhos.'],
    ['Saltaréu', '🐇', ['neutro'], 'Seus saltos alcançam o telhado dos celeiros. Adora assustar fazendeiros.'],
    ['Lebrontes', '🐇', ['neutro', 'bruto'], 'Pernas tão fortes que um chute seu derruba uma porteira de madeira.']
  ]);
  L('campos', 'tank', 'inseto', [9, 26], [
    ['Pontilho', '🐞', ['flora'], 'Cada pintinha nas costas marca um verão que sobreviveu.'],
    ['Carapintada', '🐞', ['flora', 'metal'], 'A carapaça endurece com o tempo até soar como um sino quando batida.'],
    ['Escudália', '🐞', ['metal', 'flora'], 'Protege jardins inteiros fechando as asas como um escudo dourado.']
  ]);
  L('campos', 'fast', 'inseto', [10, 28], [
    ['Zumbelo', '🐝', ['flora', 'toxina'], 'Visita mil flores por dia e nunca esquece o caminho de volta.'],
    ['Melzumba', '🐝', ['flora', 'toxina'], 'Dança em zigue-zague para contar às companheiras onde há néctar.'],
    ['Rainhamel', '🐝', ['toxina', 'flora'], 'Governa colmeias do tamanho de casas. Seu ferrão brilha como âmbar.']
  ]);
  L('campos', 'bruiser', 'campo', [16, 34], [
    ['Ronquinho', '🐷', ['neutro'], 'Fuça a terra atrás de trufas e ronca alto quando está satisfeito.'],
    ['Chafurdo', '🐖', ['neutro', 'terra'], 'Rola na lama para se proteger do sol e dos insetos.'],
    ['Javarrudo', '🐗', ['terra', 'bruto'], 'Suas presas abrem trilhas na mata fechada como arados.']
  ]);
  L('campos', 'tank', 'agua', [18, 36], [
    ['Lesmiço', '🐌', ['mare'], 'Deixa um rastro brilhante que reflete o arco-íris depois da chuva.'],
    ['Caracoleiro', '🐌', ['mare', 'terra'], 'Recolhe-se na concha e rola ladeira abaixo quando quer fugir.'],
    ['Conchalorde', '🐚', ['mare', 'metal'], 'A concha espiralada ecoa o som do mar mesmo longe da costa.']
  ]);
  L('floresta', 'fast', 'campo', [15, 32], [
    ['Nozinho', '🐿️', ['flora'], 'Esconde nozes em cem lugares diferentes e lembra de todos.'],
    ['Esquilúcio', '🐿️', ['flora', 'vento'], 'Plana de galho em galho com a membrana entre as patas.'],
    ['Copaplana', '🐿️', ['vento', 'flora'], 'Atravessa a floresta inteira sem tocar o chão, surfando nas copas.']
  ]);
  L('floresta', 'spa', 'voo', [17, 35], [
    ['Corujito', '🦉', ['mente', 'vento'], 'Gira a cabeça quase por inteiro para não perder nada da conversa.'],
    ['Penumbruja', '🦉', ['mente', 'sombra'], 'Caça no crepúsculo guiada por sonhos que ainda não aconteceram.'],
    ['Sabiorujo', '🦉', ['mente', 'sombra'], 'Diz a lenda que guarda as respostas de todas as perguntas feitas à lua.']
  ]);
  L('floresta', 'bal', 'campo', [18, 38], [
    ['Galhinho', '🦌', ['flora'], 'Os chifrinhos de broto crescem um pouco a cada manhã de orvalho.'],
    ['Cervramo', '🦌', ['flora', 'luz'], 'Flores nascem nas suas galhadas no começo da primavera.'],
    ['Coroamusgo', '🦌', ['flora', 'luz'], 'Por onde passa, a floresta cresce mais verde. É chamado de rei do bosque.']
  ]);
  L('floresta', 'atk', 'inseto', [12, 30], [
    ['Teceli', '🕷️', ['toxina'], 'Tece teias tão finas que só aparecem com o orvalho da manhã.'],
    ['Fiandeira', '🕷️', ['toxina', 'sombra'], 'Prende presas com fios mais resistentes que corda de navio.'],
    ['Tecelúgubre', '🕸️', ['toxina', 'sombra'], 'Suas teias formam labirintos inteiros onde viajantes se perdem por dias.']
  ]);
  L('cavernas', 'tank', 'mineral', [16, 34], [
    ['Minhoco', '🪱', ['terra'], 'Afofa a terra das plantações. Agricultores o tratam como amuleto.'],
    ['Cavermelho', '🪱', ['terra'], 'Escava túneis em linha reta guiado pelo calor do subsolo.'],
    ['Tunelorme', '🪱', ['terra', 'metal'], 'Seus anéis de metal atravessam rocha sólida como se fosse areia.']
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
  L('costa', 'tank', 'agua', [18, 38], [
    ['Focolete', '🦭', ['mare'], 'Bate palmas com as nadadeiras quando vê alguém conhecido.'],
    ['Focalhão', '🦭', ['mare', 'gelo'], 'Deita no gelo flutuante e se deixa levar pelas correntes.'],
    ['Morsárdico', '🦭', ['gelo', 'mare'], 'Suas presas de gelo racham icebergs para abrir passagem.']
  ]);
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
  L('costa', 'fast', 'voo', [16, 34], [
    ['Gaivolim', '🐦', ['vento', 'mare'], 'Rouba batatas dos turistas com uma precisão impressionante.'],
    ['Rajamar', '🐦', ['vento', 'mare'], 'Mergulha do alto como uma flecha para pegar peixes.'],
    ['Albatrovão', '🦅', ['vento', 'raio'], 'Voa por semanas sem pousar, atravessando tempestades no mar aberto.']
  ]);
  L('costa', 'bal', 'agua', [17, 36], [
    ['Lontrico', '🦦', ['mare'], 'Dorme boiando de mãos dadas com a família para não se perder.'],
    ['Lontrova', '🦦', ['mare', 'bruto'], 'Quebra conchas batendo-as numa pedra que carrega no bolso.'],
    ['Correntarca', '🦦', ['mare', 'bruto'], 'Comanda as correntes do rio. Pescadores pedem sua bênção antes de zarpar.']
  ]);
  L('vulcao', 'fast', 'campo', [24, 40], [
    ['Potrasa', '🐴', ['chama'], 'A crina solta faíscas quando ele galopa feliz.'],
    ['Galopira', '🐎', ['chama'], 'Corre sobre a lava sem queimar os cascos.'],
    ['Corcelume', '🦄', ['chama', 'luz'], 'Seu chifre de fogo ilumina o caminho de quem se perde à noite.']
  ]);
  L('vulcao', 'atk', 'campo', [22, 40], [
    ['Tiçãozinho', '🐕', ['chama'], 'Abana o rabo em chamas quando reencontra o treinador.'],
    ['Cãorvão', '🐕', ['chama', 'sombra'], 'Seu pelo de cinza esconde brasas que nunca apagam.'],
    ['Cerbrasa', '🐺', ['chama', 'sombra'], 'Guardião dos portões do vulcão. Três chamas dançam em suas costas.']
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
  L('pico', 'atk', 'campo', [20, 40], [
    ['Cabriscal', '🐐', ['terra'], 'Sobe paredões de pedra que nenhum alpinista conseguiria.'],
    ['Escalabode', '🐐', ['terra', 'gelo'], 'Seus chifres em espiral servem de picareta nas geleiras.'],
    ['Montecorno', '🐏', ['terra', 'gelo'], 'O choque dos seus chifres provoca avalanches no pico nevado.']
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
  L('ruinas', 'tank', 'inseto', [22, 40], [
    ['Escarabim', '🪲', ['terra', 'luz'], 'Rola bolinhas de areia que brilham ao sol do meio-dia.'],
    ['Solarabeu', '🪲', ['terra', 'luz'], 'Antigos povos pintavam sua imagem nas paredes dos templos.'],
    ['Kheprion', '🪲', ['luz', 'metal'], 'Empurra o sol pelo céu, segundo as inscrições das ruínas.']
  ]);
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
  L('costa', 'wall', 'agua', [20, 38], [
    ['Baiaquim', '🐡', ['mare', 'toxina'], 'Infla como uma bola quando fica nervoso. E fica nervoso fácil.'],
    ['Infladeiro', '🐡', ['mare', 'toxina'], 'Seus espinhos soltam um veneno que dá sono em quem encosta.'],
    ['Espinhabaia', '🐡', ['toxina', 'mare'], 'Uma fortaleza flutuante de espinhos. Nenhum predador se aproxima.']
  ]);
  L('cavernas', 'spa', 'agua', [22, 40], [
    ['Enguilim', '🐍', ['raio', 'mare'], 'Ilumina os lagos subterrâneos com pequenas descargas.'],
    ['Choquenguia', '🐍', ['raio', 'mare'], 'Paralisa presas com choques que fazem a água borbulhar.'],
    ['Voltenguia', '🐍', ['raio', 'draco'], 'Rainha dos rios escuros. Seu brilho azul revela tesouros escondidos.']
  ]);
  L('vulcao', 'tank', 'campo', [24, 40], [
    ['Tatuí', '🦔', ['terra', 'chama'], 'Enrola-se numa bolinha quente quando se assusta.'],
    ['Tatubrasa', '🦔', ['terra', 'chama'], 'Cava túneis até os bolsões de magma para tomar banho quente.'],
    ['Fornatatu', '🦔', ['chama', 'metal'], 'Sua carapaça é uma fornalha blindada. Rola sobre a lava como um meteoro.']
  ]);
  L('pico', 'spa', 'campo', [24, 42], [
    ['Nevulpi', '🦊', ['gelo'], 'Raposinha branca que some na neve, deixando só o rastro.'],
    ['Albivulpe', '🦊', ['gelo', 'mente'], 'Suas caudas criam miragens de gelo para despistar caçadores.'],
    ['Auroravulpe', '🦊', ['gelo', 'luz'], 'Quando corre pelo céu noturno, deixa a aurora boreal como rastro.']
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
  L('campos', 'fast', 'campo', [24], [
    ['Miaurelo', '🐱', ['neutro'], 'Dorme no sol da janela e só acorda para pedir carinho.'],
    ['Felinorte', '🐈', ['neutro', 'sombra'], 'Caça em silêncio absoluto. Seus olhos brilham no escuro como lanternas.']
  ]);
  L('campos', 'atk', 'campo', [22], [
    ['Latilho', '🐶', ['neutro'], 'Late para tudo, mas morre de medo de folhas voando.'],
    ['Fidelcão', '🐕', ['neutro', 'bruto'], 'Leal até o fim. Atravessa qualquer obstáculo para proteger o treinador.']
  ]);
  L('campos', 'wall', 'campo', [26], [
    ['Mumuzinha', '🐮', ['neutro'], 'Seu leite tem gosto de mel e cura o cansaço.'],
    ['Vacarrão', '🐄', ['neutro', 'terra'], 'Pasta tranquila, mas ninguém se atreve a irritá-la.']
  ], { female: 1 });
  L('campos', 'bal', 'voo', [20], [
    ['Patinhol', '🦆', ['mare', 'vento'], 'Segue em fila o primeiro treinador que vê ao nascer.'],
    ['Patomar', '🦆', ['mare', 'vento'], 'Migra cruzando oceanos e volta sempre para o mesmo lago.']
  ]);
  L('campos', 'spa', 'planta', ['item:cristal_solar'], [
    ['Botãozinho', '🌼', ['flora'], 'Um botão de flor que se abre devagar a cada elogio.'],
    ['Girassolar', '🌻', ['flora', 'luz'], 'Gira o rosto seguindo o sol e guarda a luz para soltar à noite.']
  ]);
  L('floresta', 'spa', 'agua', [30], [
    ['Peçorã', '🐸', ['toxina', 'mare'], 'Cores fortes avisam: tocar nele é má ideia.'],
    ['Dardorrã', '🐸', ['toxina', 'mare'], 'Caçadores antigos usavam seu veneno nas flechas. Ele não gostou nada disso.']
  ]);
  L('floresta', 'mystic', 'campo', [30], [
    ['Camalinho', '🦎', ['flora', 'mente'], 'Muda de cor conforme o humor. Vermelho quer dizer fome.'],
    ['Camuflóris', '🦎', ['flora', 'mente'], 'Some na folhagem tão bem que nem ele sabe onde está.']
  ]);
  L('floresta', 'tank', 'agua', [28], [
    ['Castorim', '🦫', ['mare', 'flora'], 'Rói gravetos sem parar e constrói casinhas no riacho.'],
    ['Represor', '🦫', ['mare', 'flora'], 'Suas represas criam lagos inteiros onde outros primais vivem.']
  ]);
  L('floresta', 'wall', 'campo', [32], [
    ['Preguinho', '🦥', ['neutro', 'flora'], 'Leva uma tarde inteira para descer de uma árvore.'],
    ['Preguiçalma', '🦥', ['neutro', 'flora'], 'Tão calmo que musgo e flores crescem no seu pelo.']
  ]);
  L('floresta', 'tank', 'planta', ['trade'], [
    ['Toquinho', '🪵', ['flora', 'espectro'], 'Um toco de árvore que sussurra quando ninguém está olhando.'],
    ['Troncombra', '🌲', ['flora', 'espectro'], 'Um espírito antigo que tomou a forma de uma árvore retorcida.']
  ], { female: null, rarity: ['incomum', 'raro'] });
  L('cavernas', 'tank', 'mineral', [30], [
    ['Geodinho', '💎', ['terra'], 'Parece uma pedra comum até brilhar quando feliz.'],
    ['Drusalto', '💎', ['terra', 'mente'], 'Seus cristais captam pensamentos e os devolvem como luz.']
  ], { female: null });
  L('cavernas', 'spa', 'planta', [28], [
    ['Lumisporo', '🍄', ['luz', 'flora'], 'Ilumina as cavernas com um brilho azul suave.'],
    ['Fosfungo', '🍄', ['luz', 'flora'], 'Seus esporos luminosos formam trilhas que guiam mineiros perdidos.']
  ]);
  L('cavernas', 'wall', 'amorfo', [30], [
    ['Lodinho', '💧', ['toxina'], 'Uma gota de lodo que absorve tudo o que encontra.'],
    ['Lodoborra', '💧', ['toxina', 'terra'], 'Cresce comendo resíduos e deixa as águas da caverna limpas.']
  ], { female: null });
  L('costa', 'mystic', 'agua', ['item:cristal_lunar'], [
    ['Estrelamar', '⭐', ['mare', 'mente'], 'Brilha no fundo do mar refletindo as estrelas do céu.'],
    ['Astromar', '🌟', ['mare', 'mente'], 'Dizem que é uma estrela que caiu no mar e aprendeu a nadar.']
  ], { female: null });
  L('costa', 'tank', 'agua', [30], [
    ['Ermitão', '🐚', ['mare', 'terra'], 'Troca de concha sempre que encontra uma mais bonita.'],
    ['Conchaforte', '🐚', ['mare', 'terra'], 'Mora numa concha gigante que usa como castelo e escudo.']
  ]);
  L('costa', 'spa', 'agua', [28], [
    ['Lulinha', '🦑', ['mare'], 'Solta tinta colorida quando se assusta, e se assusta fácil.'],
    ['Lulumbra', '🦑', ['mare', 'sombra'], 'Vive nas fossas escuras e hipnotiza presas com luzes piscantes.']
  ]);
  L('costa', 'fast', 'agua', [30], [
    ['Golfim', '🐬', ['mare', 'mente'], 'Salta ao lado dos barcos e assobia para chamar a atenção.'],
    ['Sonarfim', '🐬', ['mare', 'mente'], 'Enxerga com o som e conversa telepaticamente com marinheiros.']
  ]);
  L('costa', 'atk', 'agua', [26], [
    ['Camarim', '🦐', ['mare', 'bruto'], 'Pequeno e esquentado, briga com peixes dez vezes maiores.'],
    ['Pistolão', '🦐', ['mare', 'bruto'], 'Estala a garra tão rápido que a água ferve com o estalo.']
  ]);
  L('vulcao', 'tank', 'mineral', [34], [
    ['Fumarolo', '🌋', ['chama', 'terra'], 'Solta fumaça pelas costas como uma chaminé ambulante.'],
    ['Calderus', '🌋', ['chama', 'terra'], 'Um vulcão em miniatura que entra em erupção quando se irrita.']
  ], { female: null });
  L('vulcao', 'bruiser', 'campo', [36], [
    ['Rinocinza', '🦏', ['chama', 'terra'], 'Rola nas cinzas quentes para endurecer a pele.'],
    ['Rinofornalha', '🦏', ['chama', 'metal'], 'Seu chifre de metal incandescente derrete portões de ferro.']
  ]);
  L('vulcao', 'spa', 'inseto', [30], [
    ['Brasilheta', '🦋', ['chama', 'vento'], 'Uma lagarta que come carvão e solta fumacinha ao arrotar.'],
    ['Mariposfera', '🦋', ['chama', 'vento'], 'Suas asas de fogo deixam um rastro de brasas no céu da noite.']
  ]);
  L('vulcao', 'atk', 'inseto', [28], [
    ['Formigasa', '🐜', ['chama', 'bruto'], 'Trabalha sem parar carregando brasas para o formigueiro.'],
    ['Formigueira', '🐜', ['chama', 'bruto'], 'Comanda exércitos de milhares e constrói fortalezas de rocha vulcânica.']
  ]);
  L('pico', 'atk', 'campo', [34], [
    ['Uivagelo', '🐺', ['gelo'], 'Seu uivo congela a respiração no ar.'],
    ['Glaciuivo', '🐺', ['gelo', 'sombra'], 'Lidera matilhas nas noites de nevasca. Seus olhos brilham azuis.']
  ]);
  L('pico', 'bruiser', 'campo', [40], [
    ['Mamutinho', '🦣', ['gelo', 'terra'], 'Usa a tromba para fazer guerra de bolas de neve.'],
    ['Mamutundra', '🦣', ['gelo', 'terra'], 'Um colosso peludo que atravessa geleiras sem esforço.']
  ]);
  L('pico', 'mystic', 'amorfo', ['trade'], [
    ['Bonevo', '☃️', ['gelo', 'espectro'], 'Um boneco de neve que alguém fez com carinho e ganhou vida.'],
    ['Nevassombro', '☃️', ['gelo', 'espectro'], 'Aparece nas nevascas e sorri para quem está perdido.']
  ], { female: null, rarity: ['incomum', 'raro'] });
  L('pico', 'fast', 'voo', [34], [
    ['Falconevo', '🦅', ['gelo', 'vento'], 'Mergulha das nuvens geladas a uma velocidade assustadora.'],
    ['Granizálcon', '🦅', ['gelo', 'vento'], 'Bate as asas e faz chover granizo sobre os inimigos.']
  ]);
  L('ruinas', 'tank', 'humanoide', [38], [
    ['Mumiolo', '🧟', ['espectro', 'terra'], 'Enrolado em faixas antigas, tropeça nas próprias ataduras.'],
    ['Faraossário', '🧟', ['espectro', 'terra'], 'Um antigo rei que desperta para proteger seu tesouro.']
  ]);
  L('ruinas', 'spa', 'campo', [36], [
    ['Sfingato', '🐈', ['mente'], 'Faz charadas para quem quer passar e ri quando erram.'],
    ['Faraógato', '🦁', ['mente', 'luz'], 'Guardião das ruínas que só deixa passar quem responde seu enigma.']
  ]);
  L('ruinas', 'atk', 'amorfo', [34], [
    ['Caveirim', '💀', ['espectro', 'sombra'], 'Chacoalha os ossos para assustar visitantes. Funciona quase sempre.'],
    ['Ossuário', '☠️', ['espectro', 'bruto'], 'Monta o próprio corpo com ossos de antigos guerreiros.']
  ], { female: null });
  L('ruinas', 'tank', 'mineral', [36], [
    ['Gargulito', '🗿', ['terra', 'sombra'], 'Finge ser estátua de dia e passeia pelos telhados à noite.'],
    ['Gárgulon', '🗿', ['terra', 'sombra'], 'Protege templos inteiros com asas de pedra e olhar ameaçador.']
  ], { female: null });
  L('ceu', 'mystic', 'amorfo', [32], [
    ['Balãozito', '🎈', ['vento', 'espectro'], 'Flutua atrás das crianças querendo brincar.'],
    ['Zepelino', '🎈', ['vento', 'espectro'], 'Carrega passageiros perdidos até as ilhas flutuantes.']
  ], { female: null });
  L('ceu', 'fast', 'voo', [30], [
    ['Papagaito', '🪁', ['vento'], 'Dança no vento preso por uma linha que ninguém segura.'],
    ['Rabiolão', '🪁', ['vento', 'raio'], 'Sua rabiola longa atrai raios durante as tempestades.']
  ], { female: null });
  L('ceu', 'spa', 'voo', [30], [
    ['Tagarelo', '🦜', ['vento', 'mente'], 'Repete tudo o que ouve, inclusive segredos.'],
    ['Araracanto', '🦜', ['vento', 'mente'], 'Seu canto colorido muda o humor de quem escuta.']
  ]);
  L('ceu', 'fast', 'inseto', [26], [
    ['Pirilampim', '🪰', ['raio', 'luz'], 'Pisca em código para conversar com os amigos.'],
    ['Vagalumen', '🪰', ['raio', 'luz'], 'Ilumina noites inteiras em enxames que parecem céus estrelados.']
  ]);
  L('santuario', 'bal', 'campo', [45], [
    ['Corniluz', '🦄', ['luz', 'chama'], 'Nasce onde um raio de sol toca a grama do santuário.'],
    ['Kirinarca', '🦄', ['luz', 'chama'], 'Caminha sobre as nuvens e só aparece para os de coração puro.']
  ], { rarity: ['raro', 'epico'] });
  L('santuario', 'mystic', 'campo', ['item:cristal_lunar'], [
    ['Lunelho', '🐇', ['mente', 'luz'], 'Olha para a lua a noite toda, tentando voltar para lá.'],
    ['Lunalebre', '🐇', ['mente', 'luz'], 'Diz a lenda que mora na lua e desce nas noites de lua cheia.']
  ], { rarity: ['incomum', 'raro'] });
  L('costa', 'atk', 'agua', [40], [
    ['Carpinho', '🐟', ['mare'], 'Nada contra a correnteza desde que nasce, sem nunca desistir.'],
    ['Koidraco', '🐉', ['mare', 'draco'], 'Depois de subir a grande cachoeira, virou dragão.']
  ], { rarity: ['incomum', 'epico'], growth: 'lento' });
  L('cavernas', 'spa', 'mineral', [30], [
    ['Pilhinha', '🔋', ['raio', 'metal'], 'Recarrega-se dormindo perto de fios desencapados.'],
    ['Acumulátor', '🔋', ['raio', 'metal'], 'Guarda energia suficiente para iluminar uma cidade por um mês.']
  ], { female: null });
  L('floresta', 'fast', 'campo', [28], [
    ['Guaxinim', '🦝', ['sombra', 'neutro'], 'Lava a comida no riacho antes de comer, mesmo que seja roubada.'],
    ['Guaxibandido', '🦝', ['sombra', 'neutro'], 'Ladrão mascarado dos acampamentos. Nunca é pego.']
  ]);
  L('campos', 'bruiser', 'campo', [30], [
    ['Cangurinho', '🦘', ['bruto'], 'Treina socos no ar dentro da bolsa da mãe.'],
    ['Saltamurro', '🦘', ['bruto', 'terra'], 'Pula e soca ao mesmo tempo. Campeão invicto das planícies.']
  ]);

  // ── Espécies únicas ───────────────────────────────────────
  L('floresta', 'mystic', 'humanoide', [], [['Fadelume', '🧚', ['luz', 'mente'], 'Uma fadinha que acende flores ao tocá-las.']], { female: 0.8 });
  L('ruinas', 'spa', 'humanoide', [], [['Druídico', '🧝', ['flora', 'mente'], 'Guardião das árvores sagradas, fala a língua das raízes.']]);
  L('campos', 'spa', 'voo', [], [['Pavonádio', '🦚', ['luz', 'vento'], 'Abre o leque de penas e hipnotiza com cores que mudam.']]);
  L('costa', 'mystic', 'voo', [], [['Flamingala', '🦩', ['mare', 'luz'], 'Dorme numa perna só e sonha com o pôr do sol.']]);
  L('costa', 'tank', 'agua', [], [['Atolador', '🦛', ['mare', 'terra'], 'Parece preguiçoso, mas é o primal mais territorial do rio.']]);
  L('campos', 'mystic', 'campo', [], [['Altaneira', '🦒', ['neutro', 'mente'], 'Vê tudo do alto e avisa a manada quando há perigo.']]);
  L('campos', 'fast', 'campo', [], [['Listrovolt', '🦓', ['raio', 'neutro'], 'As listras piscam como letreiros quando ele corre.']]);
  L('vulcao', 'wall', 'campo', [], [['Oásio', '🐪', ['terra', 'chama'], 'Guarda água fresca nas corcovas para viajantes do deserto.']]);
  L('floresta', 'bruiser', 'campo', [], [['Bambuzão', '🐼', ['bruto', 'flora'], 'Come bambu o dia todo e treina artes marciais à tarde.']]);
  L('vulcao', 'atk', 'campo', [], [['Tigrasa', '🐯', ['chama', 'bruto'], 'Suas listras são marcas de fogo que brilham na caça.']]);
  L('santuario', 'atk', 'campo', [], [['Jubaréu', '🦁', ['luz', 'bruto'], 'Sua juba dourada brilha como o sol do meio-dia.']], { rarity: ['epico'], bst: [520] });
  L('costa', 'mystic', 'voo', [], [['Alvicisne', '🦢', ['mare', 'luz'], 'Desliza no lago sem fazer ondas, de tão leve.']]);
  L('ruinas', 'fast', 'humanoide', [], [['Breuninja', '🥷', ['sombra', 'bruto'], 'Ninguém nunca o viu chegar, só ir embora.']]);
  L('ceu', 'spa', 'indef', [], [['Ovnilho', '🛸', ['metal', 'mente'], 'Paira sobre os campos à noite e some ao ser notado.']], { female: null });
  L('ruinas', 'spa', 'planta', [], [['Mandragrito', '🥕', ['flora', 'espectro'], 'Quando arrancado da terra, solta um grito ensurdecedor.']]);
  L('pico', 'mystic', 'amorfo', [], [['Prismagelo', '❄️', ['gelo', 'luz'], 'Um floco de neve vivo, cada um com um desenho diferente.']], { female: null });
  L('campos', 'fast', 'planta', [], [['Dentelião', '🌾', ['vento', 'flora'], 'Espalha sementes ao vento a cada espirro.']], { rarity: ['incomum'], bst: [440] });

  return HABITAT;
}

// ── Lendários e míticos novos ───────────────────────────────
function legends(S) {
  const LEG = (name, emoji, types, base, rarity, desc) => S(slug(name), name, emoji, types, base, { rarity, growth: 'lento', egg: 'indef', female: null, yield: { hp: 1, atk: 1, spa: 1 }, desc });
  LEG('Glacirion', '🧊', ['gelo', 'draco'], [100, 125, 100, 115, 95, 95], 'lendario', 'Dragão adormecido sob o gelo eterno. Quando acorda, o inverno dura cem anos.');
  LEG('Sylvanthra', '🌳', ['flora', 'luz'], [105, 95, 105, 120, 120, 85], 'lendario', 'A primeira árvore do mundo. Toda floresta de Primalis nasceu de suas sementes.');
  LEG('Noctarion', '🌑', ['sombra', 'espectro'], [95, 110, 90, 130, 95, 110], 'lendario', 'Engole a luz da lua nas noites sem estrelas.');
  LEG('Metallyth', '⚙️', ['metal', 'mente'], [100, 115, 130, 110, 110, 65], 'lendario', 'Um titã de metal vivo que pensa em engrenagens do tamanho de cidades.');
  LEG('Zephyrion', '🌪️', ['vento'], [90, 115, 85, 115, 85, 140], 'lendario', 'Senhor dos ventos. Seu voo desenha furacões no oceano.');
  LEG('Venomarca', '☠️', ['toxina', 'draco'], [100, 125, 95, 115, 100, 95], 'lendario', 'Uma serpente alada cujo veneno corroeu montanhas inteiras.');
  LEG('Lunaris', '🌙', ['mente', 'gelo'], [100, 85, 100, 130, 125, 90], 'lendario', 'Guardiã da lua. Seu canto traz sonhos tranquilos a todo o continente.');
  LEG('Cronolith', '⏳', ['mente', 'metal'], [100, 100, 100, 120, 100, 110], 'mitico', 'Dizem que controla o tempo. Ninguém lembra de tê-lo visto duas vezes.');
  LEG('Gaiara', '🌍', ['terra', 'flora'], [120, 110, 110, 100, 110, 80], 'mitico', 'O espírito do próprio mundo. Quando chora, nascem os rios.');
  LEG('Névoarca', '🌫️', ['mare', 'espectro'], [95, 90, 100, 125, 120, 100], 'mitico', 'Navega oceanos de névoa e recolhe as almas dos marinheiros perdidos.');
}

module.exports = { register, legends, slug };
