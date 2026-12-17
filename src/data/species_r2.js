'use strict';
// Espécies da Região 2, o Arquipélago de Solmar. Ficam no fim do Códex (depois da Seraphyx), para não mudar
// a numeração das espécies e das famílias que já existem. Todas levam region: 'r2'.
const { makeL } = require('./species_more');

const STARTER = { rarity: ['epico', 'epico', 'epico'], starter: true, female: 0.125, growth: 'medio_lento', bst: [309, 405, 530] };

function register(S) {
  const HABITAT = [];
  const addHabitat = (zone, id, need = 0) => HABITAT.push([zone, id, need]);
  const L = makeL(S, addHabitat, { region: 'r2' });

  // ── Iniciais do arquipélago ───────────────────────────────
  L('selva', 'spa', 'planta', [16, 36], [
    ['Capiflor', '🦫', ['flora'], 'Filhote de capivara que cochila na beira do rio com uma vitória-régia na cabeça.'],
    ['Capivarde', '🦫', ['flora'], 'Flores aquáticas brotam nas suas costas quando ele passa o dia boiando ao sol.'],
    ['Capitânia', '🦫', ['flora', 'mare'], 'Gigante sereno que carrega um jardim aquático nas costas. Todos os bichos do rio descansam à sua sombra.']
  ], STARTER);
  L('dunas', 'atk', 'campo', [16, 36], [
    ['Faguati', '🦝', ['chama'], 'Quati curioso cujos anéis do rabo brilham como brasas quando ele fareja comida.'],
    ['Quatibrasa', '🦝', ['chama'], 'Escala coqueiros em segundos e deixa um rastro de fumaça no tronco.'],
    ['Quatinferno', '🦝', ['chama', 'bruto'], 'Líder do bando, gira o rabo em chamas como um chicote de fogo.']
  ], STARTER);
  L('aurora', 'wall', 'agua', [16, 36], [
    ['Manatim', '🦛', ['mare'], 'Filhote de peixe-boi que segue os barcos pedindo carinho na barriga.'],
    ['Manatuba', '🦛', ['mare'], 'Canta debaixo d’água num tom tão grave que acalma tempestades pequenas.'],
    ['Sirenor', '🦛', ['mare', 'mente'], 'Sábio dos mares mornos. Lê os pensamentos de quem mergulha perto dele.']
  ], STARTER);

  // ── Praia da Aurora ───────────────────────────────────────
  L('aurora', 'bal', 'voo', [22], [
    ['Bolsabico', '🦢', ['neutro', 'vento'], 'Guarda tudo o que acha na bolsa do bico: conchas, chinelos e às vezes um caranguejo irritado.'],
    ['Pelicaneiro', '🦢', ['mare', 'vento'], 'Pesca mergulhando de bico das alturas e divide o peixe com os pescadores.']
  ]);
  L('aurora', 'tank', 'planta', [24], [
    ['Coquinho', '🌲', ['flora'], 'Um coco que criou perninhas e rola pela areia quando sente medo.'],
    ['Coqueirão', '🌲', ['flora', 'terra'], 'Coqueiro ambulante que derruba cocos duros como pedra em quem invade a praia.']
  ]);
  L('aurora', 'fast', 'inseto', [14, 32], [
    ['Libelim', '🪰', ['vento'], 'Paira parado no ar sobre as poças e some num piscar de olhos.'],
    ['Libelúmen', '🪰', ['vento', 'raio'], 'As asas faíscam como vidro ao sol e zumbem como fios de alta tensão.'],
    ['Libelectra', '🪰', ['raio', 'vento'], 'Cruza o arquipélago em minutos riscando o céu com um rastro elétrico.']
  ]);

  // ── Manguezal Encantado ───────────────────────────────────
  L('manguezal', 'fast', 'voo', [18, 36], [
    ['Guarinho', '🦩', ['vento', 'mare'], 'Filhote de guará ainda cinzento. Fica vermelho conforme come caranguejinhos.'],
    ['Guaraluz', '🦩', ['vento', 'mare'], 'Suas penas vermelhas refletem o pôr do sol e cegam os predadores.'],
    ['Guarárubro', '🦩', ['vento', 'chama'], 'Quando abre as asas escarlates, o mangue inteiro parece pegar fogo.']
  ]);
  L('manguezal', 'wall', 'planta', [20, 40], [
    ['Radicim', '🪵', ['flora', 'sombra'], 'Um nó de raiz com olhinhos que se esconde na lama quando a maré sobe.'],
    ['Mangrival', '🪵', ['flora', 'sombra'], 'Anda sobre raízes compridas como pernas de pau por cima da água escura.'],
    ['Manguardião', '🪵', ['flora', 'espectro'], 'Espírito antigo do mangue. Prende invasores entre raízes que surgem do nada.']
  ]);
  L('manguezal', 'spa', 'agua', [20, 38], [
    ['Hipocampim', '🐟', ['mare'], 'Cavalo-marinho minúsculo que se segura nas raízes com a cauda enrolada.'],
    ['Hipocorrente', '🐟', ['mare'], 'Nada de pé e solta jatos de água pelo focinho como um canhão.'],
    ['Hipocampeão', '🐟', ['mare', 'draco'], 'Galopa sobre as ondas com barbatanas que viraram asas. Os pescadores o chamam de cavalo do mar.']
  ]);

  // ── Dunas Douradas ────────────────────────────────────────
  L('dunas', 'tank', 'campo', [30], [
    ['Corcovinho', '🐪', ['terra'], 'Filhote de camelo que guarda água na corcova e cospe quando é provocado.'],
    ['Dromedaurum', '🐪', ['terra', 'metal'], 'Suas corcovas viraram cúpulas de ouro. Caravanas inteiras seguem seus passos.']
  ]);
  L('dunas', 'fast', 'planta', [26], [
    ['Rolamato', '🌾', ['flora', 'vento'], 'Uma bola de mato seco que rola pelo deserto atrás do vento.'],
    ['Turbilhardo', '🌾', ['flora', 'vento'], 'Gira tão rápido que vira um redemoinho de espinhos e areia.']
  ]);
  L('dunas', 'mystic', 'mineral', [24, 42], [
    ['Ampulhim', '⏳', ['terra', 'mente'], 'Uma ampulheta viva. Quando a areia acaba, ele vira de cabeça para baixo e começa tudo de novo.'],
    ['Ampulhorus', '⏳', ['terra', 'mente'], 'Consegue atrasar o tempo por um segundo ao seu redor.'],
    ['Cronareia', '⏳', ['terra', 'mente'], 'Guarda na areia dourada as lembranças de mil anos do deserto.']
  ], { female: null });
  L('dunas', 'bruiser', 'campo', [28], [
    ['Suricatim', '🐿️', ['neutro', 'terra'], 'Fica de vigia em pé no alto das dunas e apita ao ver perigo.'],
    ['Suricapitão', '🐿️', ['bruto', 'terra'], 'Comanda o bando como um general e enfrenta cobras sem piscar.']
  ]);

  // ── Selva Esmeralda ───────────────────────────────────────
  L('selva', 'atk', 'voo', [22, 40], [
    ['Tucanim', '🦜', ['vento', 'flora'], 'Filhote de tucano com um bico maior que o corpo inteiro.'],
    ['Tucambico', '🦜', ['vento', 'flora'], 'O bico colorido muda de cor conforme as frutas que come.'],
    ['Tucanrei', '🦜', ['vento', 'bruto'], 'Racha cocos com uma bicada só e governa o alto das árvores.']
  ]);
  L('selva', 'bruiser', 'campo', [32], [
    ['Tamandim', '🦡', ['neutro'], 'Fareja formigueiros a quilômetros com a língua comprida sempre para fora.'],
    ['Tamandarte', '🦡', ['terra', 'bruto'], 'Suas garras escavam pedra. Quando fica de pé e abre os braços, até onças recuam.']
  ]);
  L('selva', 'spa', 'planta', [24, 42], [
    ['Jarrim', '🌼', ['flora', 'toxina'], 'Uma planta-jarro pequena que atrai insetos com um cheiro de doce.'],
    ['Nepentoso', '🌼', ['flora', 'toxina'], 'Seus jarros cheios de néctar ácido balançam como sinos.'],
    ['Devorânthea', '🌼', ['flora', 'toxina'], 'Uma planta carnívora gigante que anda arrastando as raízes pela selva.']
  ], { female: null });
  L('selva', 'mystic', 'inseto', [26, 44], [
    ['Orantim', '🪲', ['flora', 'mente'], 'Louva-a-deus filhote que passa horas parado como se estivesse rezando.'],
    ['Orafolha', '🪲', ['flora', 'mente'], 'Medita sobre as folhas e sente qualquer vibração da selva.'],
    ['Mantisábio', '🪲', ['mente', 'flora'], 'Mestre das artes marciais da selva. Lê o golpe do oponente antes de ele pensar em atacar.']
  ]);

  // ── Pântano Neblinoso ─────────────────────────────────────
  L('pantano', 'bruiser', 'agua', [34], [
    ['Bagrinho', '🐟', ['mare', 'terra'], 'Peixinho de bigodes compridos que fuça a lama atrás de comida.'],
    ['Bagrão', '🐟', ['mare', 'terra'], 'Engole pedras do fundo do pântano e dorme por semanas depois.']
  ]);
  L('pantano', 'tank', 'mineral', [28, 46], [
    ['Turfim', '🗿', ['toxina', 'terra'], 'Um bolinho de turfa e musgo que borbulha quando está contente.'],
    ['Lodaçal', '🗿', ['toxina', 'terra'], 'Arrasta-se pelo pântano engolindo tudo o que afunda.'],
    ['Pantanário', '🗿', ['terra', 'toxina'], 'Um gigante de lama com flores de lótus brotando dos ombros.']
  ], { female: null });

  // ── Fossa Abissal ─────────────────────────────────────────
  L('abismo', 'spa', 'amorfo', [30, 48], [
    ['Medusim', '🦑', ['mare', 'espectro'], 'Uma água-viva transparente que brilha em azul quando alguém se aproxima.'],
    ['Medusombra', '🦑', ['mare', 'espectro'], 'Seus tentáculos compridos deixam um rastro de luz fantasmagórica.'],
    ['Medusarca', '🦑', ['espectro', 'mare'], 'Rainha das profundezas. Sua coroa de tentáculos ilumina a fossa inteira.']
  ], { female: null });
  L('abismo', 'atk', 'agua', [36], [
    ['Abissim', '🐡', ['mare', 'luz'], 'Peixe-pescador filhote com uma lanterninha na cabeça que pisca sem parar.'],
    ['Iscalume', '🐡', ['mare', 'sombra'], 'Atrai presas com a luz da isca e abre uma bocarra cheia de dentes.']
  ]);
  L('abismo', 'tank', 'agua', [38], [
    ['Nautilim', '🐚', ['mare', 'terra'], 'Mora numa concha em espiral e sobe e desce controlando o ar lá dentro.'],
    ['Amonitarca', '🐚', ['terra', 'mare'], 'Um fóssil vivo de concha gigante, mais velho que as próprias ilhas.']
  ]);

  // ── Cidadela Mecânica ─────────────────────────────────────
  L('cidadela', 'spa', 'mineral', [26, 44], [
    ['Imantim', '🔋', ['metal'], 'Um ímã de ferradura com olhinhos. Gruda em panelas, cercas e chaves alheias.'],
    ['Ferromante', '🔋', ['metal', 'mente'], 'Faz parafusos e engrenagens flutuarem ao seu redor como planetas.'],
    ['Magnetarca', '🔋', ['metal', 'mente'], 'Controla o magnetismo da cidadela inteira. Bússolas enlouquecem quando ele passa.']
  ], { female: null });
  L('cidadela', 'wall', 'mineral', [40], [
    ['Sinetim', '🔔', ['metal', 'luz'], 'Um sininho de bronze que toca sozinho quando alguém está em perigo.'],
    ['Carrilhão', '🔔', ['metal', 'luz'], 'Um conjunto de sinos vivos. Seu toque desfaz ilusões e afasta espíritos.']
  ], { female: null });

  // ── Picos Prismáticos ─────────────────────────────────────
  L('prismas', 'fast', 'voo', [24, 'item:cristal_prismatico'], [
    ['Colibrim', '🐦', ['luz', 'vento'], 'Beija-flor tão rápido que só se vê o arco-íris que fica para trás.'],
    ['Colibrilho', '🐦', ['luz', 'vento'], 'Bebe o orvalho dos cristais e brilha com todas as cores.'],
    ['Colibrisma', '🐦', ['luz', 'gelo'], 'Suas penas viraram prismas de gelo que dividem a luz em sete feixes cortantes.']
  ]);
  L('prismas', 'bruiser', 'campo', [44], [
    ['Alcezinho', '🦌', ['gelo', 'terra'], 'Filhote de alce com chifrinhos de gelo que tilintam quando ele corre.'],
    ['Alcegelo', '🦌', ['gelo', 'terra'], 'Seus chifres de cristal de gelo são largos como galhos de árvore e cortam nevascas.']
  ]);

  // ── Ninho Estelar ─────────────────────────────────────────
  L('ninho', 'spa', 'voo', [34, 56], [
    ['Mantelim', '🐋', ['vento', 'luz'], 'Uma raia-manta pequenina que nada pelo ar como se o céu fosse mar.'],
    ['Mantastral', '🐋', ['vento', 'luz'], 'Plana entre as nuvens à noite e suas manchas brilham como estrelas.'],
    ['Mantaurora', '🐋', ['vento', 'draco'], 'Raia colossal dos céus. Quando passa, deixa uma aurora no rastro.']
  ], { pseudo: true });

  return HABITAT;
}

// Lendários do arquipélago (registrados depois das linhas, com golpe assinatura)
function registerLegends(S, addHabitat) {
  S('boitara', 'Boitarã', '🐍', ['chama', 'espectro'], [95, 110, 90, 130, 100, 105], { region: 'r2', rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { spa: 3 }, signature: [[1, 'fogo_serpente']], desc: 'A serpente de fogo dos campos. Protege as matas e queima quem as incendeia.' });
  S('curupyra', 'Curupyra', '🐗', ['flora', 'bruto'], [110, 135, 100, 80, 95, 110], { region: 'r2', rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { atk: 3 }, signature: [[1, 'rastro_invertido']], desc: 'Guardião da selva com crina de fogo vermelho e cascos virados para trás: seus rastros enganam caçadores.' });
  S('perolarca', 'Perolarca', '🐚', ['mare', 'luz'], [115, 85, 125, 115, 125, 80], { region: 'r2', rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { def: 1, spd: 2 }, signature: [[1, 'mare_perolada']], desc: 'Uma concha colossal com uma pérola que brilha como a lua. Dizem que as ilhas nasceram de suas pérolas.' });
  for (const id of ['boitara', 'curupyra', 'perolarca']) addHabitat('ninho', id);
}

module.exports = { register, registerLegends };
