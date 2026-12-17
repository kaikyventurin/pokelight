'use strict';
// Temperamentos, zonas, líderes de arena, liga e treinadores aleatórios.
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const STAT_NAMES = { hp: 'PV', atk: 'Ataque', def: 'Defesa', spa: 'Atq. Esp.', spd: 'Def. Esp.', spe: 'Velocidade', acc: 'Precisão', eva: 'Evasão' };

// ── Temperamentos (5×5: +linha / -coluna; diagonal neutra) ──
const NATURE_GRID = [
  ['Equilibrado', 'Impetuoso', 'Teimoso', 'Rebelde', 'Brutal'],
  ['Destemido', 'Estoico', 'Prudente', 'Relaxado', 'Paciente'],
  ['Sonhador', 'Gentil', 'Sábio', 'Excêntrico', 'Meticuloso'],
  ['Sereno', 'Tranquilo', 'Reservado', 'Plácido', 'Contido'],
  ['Ansioso', 'Inquieto', 'Alegre', 'Ingênuo', 'Disperso']
];
const NAT_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];
const NATURES = {};
NATURE_GRID.forEach((row, i) => row.forEach((name, j) => {
  const id = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  NATURES[id] = { id, name, plus: i === j ? null : NAT_STATS[i], minus: i === j ? null : NAT_STATS[j] };
}));

// ── Zonas ──
// species: [id, peso extra opcional]; loot: itens de expedição com chance (%)
const ZONES = [
  { id: 'campos', name: 'Campos Iniciais', emoji: '🌾', badges: 0, levels: [3, 15], colors: ['#14532d', '#365314'], desc: 'Planícies tranquilas onde todo treinador começa sua jornada.',
    species: ['pipiu', 'roedin', 'casulim', 'florinha', 'lobisco', 'sombrin', 'kitsu', 'toxilho'],
    loot: [['baga_doce', 45], ['pao_mel', 20], ['capsula', 18], ['pocao', 15], ['cafe_forte', 5]] },
  { id: 'floresta', name: 'Floresta Sussurrante', emoji: '🌲', badges: 1, levels: [9, 22], colors: ['#052e16', '#14532d'], desc: 'Bosque antigo repleto de cogumelos brilhantes e ervas raras.',
    species: ['casulim', 'cogumelim', 'florinha', 'toxilho', 'lobisco', 'kitsu', 'brotinho', 'cactinho', 'lumipteris'],
    loot: [['baga_doce', 40], ['pao_mel', 25], ['remedio', 10], ['super_capsula', 10], ['antidoto', 12], ['cristal_solar', 2]] },
  { id: 'cavernas', name: 'Cavernas de Cristal', emoji: '💎', badges: 2, levels: [15, 29], colors: ['#1e1b4b', '#312e81'], desc: 'Túneis iluminados por cristais que vibram com energia primal.',
    species: ['pedrisco', 'morceguito', 'ferrugo', 'areio', 'brumelo', 'escamito', 'rochedo'],
    loot: [['pao_mel', 25], ['super_pocao', 15], ['super_capsula', 15], ['cristal_lunar', 3], ['cristal_glacial', 3], ['essencia_genetica', 1]] },
  { id: 'costa', name: 'Costa Coral', emoji: '🏝️', badges: 3, levels: [21, 35], colors: ['#0c4a6e', '#075985'], desc: 'Praias de areia branca e recifes vivos cheios de primais aquáticos.',
    species: ['escamim', 'pincal', 'gotinho', 'pipiu', 'ventarol'],
    loot: [['peixe_assado', 40], ['capsula_marinha', 12], ['super_pocao', 15], ['cristal_marinho', 4], ['doce_estelar', 4]] },
  { id: 'vulcao', name: 'Vulcão Rubro', emoji: '🌋', badges: 4, levels: [27, 41], colors: ['#450a0a', '#7c2d12'], desc: 'Forjas vulcânicas abandonadas com rios de lava e minérios raros.',
    species: ['areio', 'fagulho', 'punhito', 'pedrisco', 'ferrugo', 'duneiro', 'murrador', 'faiscol'],
    loot: [['ensopado', 25], ['hiper_pocao', 12], ['ultra_capsula', 8], ['cristal_igneo', 5], ['cristal_trovao', 4], ['pomada', 15]] },
  { id: 'pico', name: 'Pico Nevado', emoji: '🏔️', badges: 5, levels: [33, 47], colors: ['#0f172a', '#1e3a5f'], desc: 'Montanhas congeladas onde a nevasca nunca cessa.',
    species: ['gelinho', 'ventarol', 'noctivo', 'murrador', 'escamito', 'nevasko', 'tempestor'],
    loot: [['ensopado', 30], ['cafe_forte', 20], ['ultra_capsula', 10], ['cristal_glacial', 6], ['aquecedor', 15], ['amuleto_sorte', 2]] },
  { id: 'ruinas', name: 'Ruínas Sombrias', emoji: '🏛️', badges: 6, levels: [39, 53], colors: ['#1c1917', '#3b0764'], desc: 'Templos esquecidos onde espíritos guardam relíquias antigas.',
    species: ['brumelo', 'assombro', 'sombrin', 'umbrafel', 'sonhito', 'hipnoz', 'lobravo', 'lumen', 'kitsu'],
    loot: [['ensopado', 25], ['capsula_crepuscular', 12], ['hiper_pocao', 12], ['cristal_lunar', 6], ['reviver', 8], ['essencia_genetica', 2], ['pergaminho_temperamento', 1]] },
  { id: 'ceu', name: 'Céu Tempestuoso', emoji: '⛈️', badges: 7, levels: [45, 59], colors: ['#172554', '#1e1b4b'], desc: 'Ilhas flutuantes cercadas por tempestades eternas.',
    species: ['tempestor', 'voltarde', 'aureol', 'draquelon', 'engrenix', 'lumipteris', 'noctivo'],
    loot: [['banquete', 15], ['ultra_capsula', 15], ['pocao_maxima', 8], ['cristal_trovao', 6], ['cristal_solar', 6], ['fruto_ancestral', 2]] },
  { id: 'santuario', name: 'Santuário Primordial', emoji: '🌌', badges: 8, levels: [52, 70], colors: ['#020617', '#4c1d95'], desc: 'O lugar onde os primeiros primais nasceram. Lendas caminham por aqui.',
    species: ['wyrmaro', 'oraculon', 'lamentur', 'solarys', 'kitsunar', 'leviatar', 'montaurus', 'colossomo', 'ignivar', 'abyssor', 'fulgurax', 'terranox'],
    loot: [['banquete', 20], ['pocao_maxima', 12], ['reviver_max', 4], ['fruto_ancestral', 5], ['essencia_genetica', 4], ['capsula_mestra', 0.3], ['ovo_misterioso', 2]] }
];
// ── Zonas da Região 2: Arquipélago de Solmar ──
ZONES.push(
  { id: 'aurora', name: 'Praia da Aurora', emoji: '🌅', badges: 0, levels: [3, 15], colors: ['#7c2d12', '#0e7490'], desc: 'Areia rosada, coqueiros e o primeiro sol do arquipélago.',
    species: [], loot: [['baga_doce', 40], ['peixe_assado', 25], ['capsula', 18], ['pocao', 15], ['capsula_tropical', 4]] },
  { id: 'manguezal', name: 'Manguezal Encantado', emoji: '🌿', badges: 1, levels: [9, 22], colors: ['#14532d', '#134e4a'], desc: 'Raízes que andam, águas escuras e caranguejos que cantam ao entardecer.',
    species: [], loot: [['pao_mel', 25], ['peixe_assado', 25], ['antidoto', 15], ['super_capsula', 10], ['capsula_tropical', 8], ['cristal_marinho', 2]] },
  { id: 'dunas', name: 'Dunas Douradas', emoji: '🏜️', badges: 2, levels: [15, 29], colors: ['#78350f', '#a16207'], desc: 'Um deserto de areia dourada que muda de forma a cada noite.',
    species: [], loot: [['pao_mel', 25], ['super_pocao', 15], ['super_capsula', 15], ['capsula_tropical', 8], ['cristal_igneo', 3], ['essencia_genetica', 1]] },
  { id: 'selva', name: 'Selva Esmeralda', emoji: '🌴', badges: 3, levels: [21, 35], colors: ['#052e16', '#166534'], desc: 'Árvores do tamanho de torres, cipós e cachoeiras escondidas.',
    species: [], loot: [['baga_doce', 30], ['ensopado', 15], ['super_pocao', 15], ['capsula_tropical', 10], ['cristal_solar', 4], ['doce_estelar', 3]] },
  { id: 'pantano', name: 'Pântano Neblinoso', emoji: '🪷', badges: 4, levels: [27, 41], colors: ['#1c1917', '#365314'], desc: 'Névoa espessa, lótus gigantes e borbulhas que ninguém sabe de onde vêm.',
    species: [], loot: [['ensopado', 25], ['hiper_pocao', 12], ['ultra_capsula', 8], ['capsula_crepuscular', 10], ['pomada', 15], ['cristal_lunar', 4]] },
  { id: 'abismo', name: 'Fossa Abissal', emoji: '🫧', badges: 5, levels: [33, 47], colors: ['#020617', '#0c4a6e'], desc: 'O fundo do mar do arquipélago, onde só a luz dos primais ilumina o caminho.',
    species: [], loot: [['peixe_assado', 30], ['capsula_marinha', 12], ['ultra_capsula', 10], ['cristal_marinho', 6], ['reviver', 8], ['amuleto_sorte', 2]] },
  { id: 'cidadela', name: 'Cidadela Mecânica', emoji: '🏭', badges: 6, levels: [39, 53], colors: ['#1e293b', '#44403c'], desc: 'Uma cidade de cobre abandonada onde as máquinas ainda trabalham sozinhas.',
    species: [], loot: [['ensopado', 25], ['hiper_pocao', 12], ['ultra_capsula', 12], ['cristal_trovao', 6], ['elixir', 6], ['essencia_genetica', 2], ['pergaminho_temperamento', 1]] },
  { id: 'prismas', name: 'Picos Prismáticos', emoji: '🔷', badges: 7, levels: [45, 59], colors: ['#164e63', '#4c1d95'], desc: 'Montanhas de cristal que dividem a luz do sol em arco-íris.',
    species: [], loot: [['banquete', 15], ['ultra_capsula', 15], ['pocao_maxima', 8], ['cristal_prismatico', 6], ['cristal_glacial', 5], ['fruto_ancestral', 2]] },
  { id: 'ninho', name: 'Ninho Estelar', emoji: '🌠', badges: 8, levels: [52, 70], colors: ['#020617', '#831843'], desc: 'Uma ilha no céu onde caem as estrelas cadentes. Os lendários do arquipélago vivem aqui.',
    species: [], loot: [['banquete', 20], ['pocao_maxima', 12], ['reviver_max', 4], ['fruto_ancestral', 5], ['cristal_prismatico', 4], ['capsula_mestra', 0.3], ['ovo_misterioso', 2]] }
);
const R2_ZONES = new Set(['aurora', 'manguezal', 'dunas', 'selva', 'pantano', 'abismo', 'cidadela', 'prismas', 'ninho']);
for (const z of ZONES) z.region = R2_ZONES.has(z.id) ? 'r2' : 'r1';
const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));

// Espécies novas (species_more.js): a forma base vai para a zona de origem; formas evoluídas vão para a
// primeira zona, a partir da de origem, cujo nível máximo alcança o nível em que evoluem.
{
  const { HABITAT = [] } = require('./species');
  for (const [from, id, need] of HABITAT) {
    const start = Math.max(0, ZONES.findIndex(z => z.id === from));
    const same = ZONES.slice(start).filter(z => z.region === ZONES[start].region);
    const zone = need ? same.find(z => z.levels[1] >= need) || same[same.length - 1] : ZONES[start];
    if (!zone.species.includes(id)) zone.species.push(id);
  }
  // Região 2: espécies que também aparecem em outras zonas do arquipélago (deixa cada zona mais variada)
  const EXTRA = {
    aurora: ['hipocampim', 'suricatim', 'rolamato', 'guarinho'],
    manguezal: ['bagrinho', 'jarrim', 'coquinho', 'bolsabico'],
    dunas: ['libelumen', 'tamandim', 'turfim'],
    selva: ['guaraluz', 'libelumen', 'hipocorrente'],
    pantano: ['mangrival', 'nepentoso', 'abissim', 'medusim', 'orafolha'],
    abismo: ['bagrao', 'hipocorrente', 'iscalume', 'amonitarca', 'pelicaneiro'],
    cidadela: ['carrilhao', 'dromedaurum', 'lodacal', 'ampulhorus', 'tamandarte'],
    prismas: ['colibrilho', 'alcegelo', 'carrilhao', 'mantelim', 'ferromante', 'libelectra'],
    ninho: ['colibrisma', 'mantastral', 'cronareia', 'medusarca']
  };
  for (const [zid, list] of Object.entries(EXTRA)) for (const id of list) if (!ZONE[zid].species.includes(id)) ZONE[zid].species.push(id);
  // lendários que não estão em nenhuma zona aparecem no Santuário (os míticos só por evento/painel)
  const { SPECIES } = require('./species');
  const placed = new Set(ZONES.flatMap(z => z.species));
  for (const sp of Object.values(SPECIES)) if (sp.rarity === 'lendario' && !placed.has(sp.id)) ZONE[sp.region === 'r2' ? 'ninho' : 'santuario'].species.push(sp.id);
}

// ── Arenas ──
const ARENAS = [
  { id: 'a1', leader: 'Tobias', title: 'O Muro de Pedra', type: 'terra', badge: 'Insígnia Rocha', emoji: '🪨', money: 1500,
    team: [['pedrisco', 18], ['areio', 19], ['rochedo', 20]], quote: 'Minha defesa é inabalável. Quero ver você me derrubar!' },
  { id: 'a2', leader: 'Marina', title: 'A Senhora das Marés', type: 'mare', badge: 'Insígnia Onda', emoji: '🌊', money: 2400,
    team: [['escamim', 25], ['pincal', 26], ['barbatrom', 26], ['marolha', 27]], quote: 'O mar é calmo até a tempestade chegar.' },
  { id: 'a3', leader: 'Volt', title: 'O Relâmpago Vivo', type: 'raio', badge: 'Insígnia Faísca', emoji: '⚡', money: 3300,
    team: [['faiscol', 32], ['engrenix', 33], ['voltarde', 34]], quote: 'Pisque e você já perdeu!' },
  { id: 'a4', leader: 'Flora', title: 'A Jardineira Silenciosa', type: 'flora', badge: 'Insígnia Raiz', emoji: '🌿', money: 4200,
    team: [['fungaris', 38], ['cactuspina', 39], ['petalis', 39], ['ramagem', 40]], quote: 'Toda semente carrega a força de uma floresta.' },
  { id: 'a5', leader: 'Kaio', title: 'O Punho de Ferro', type: 'bruto', badge: 'Insígnia Punho', emoji: '👊', money: 5100,
    team: [['murrador', 44], ['lobravo', 45], ['rinobesouro', 45], ['colossomo', 46]], quote: 'Sem atalhos. Só treino, suor e força!' },
  { id: 'a6', leader: 'Selene', title: 'A Vidente Pálida', type: 'espectro', badge: 'Insígnia Véu', emoji: '👻', money: 6000,
    team: [['assombro', 50], ['hipnoz', 51], ['cavalassombro', 51], ['lamentur', 52]], quote: 'Eu já vi como esta batalha termina...' },
  { id: 'a7', leader: 'Ignis', title: 'O Coração do Vulcão', type: 'chama', badge: 'Insígnia Brasa', emoji: '🔥', money: 6900,
    team: [['duneiro', 56], ['labareon', 57], ['solarys', 57], ['pyrodraco', 58]], quote: 'Minha chama queima mais forte que a sua determinação?' },
  { id: 'a8', leader: 'Boreal', title: 'A Aurora Congelada', type: 'gelo', badge: 'Insígnia Aurora', emoji: '❄️', money: 8000,
    team: [['nevasko', 62], ['tsunarca', 63], ['leviatar', 63], ['draquelon', 64], ['wyrmaro', 64]], quote: 'Apenas os mais frios de mente chegam à Liga.' }
];
const LEAGUE = [
  { id: 'e1', leader: 'Morgana', title: 'Elite das Sombras', type: 'sombra', emoji: '🌑', money: 9000,
    team: [['umbrafel', 73], ['pecanhar', 74], ['agourel', 75], ['cactuspina', 75], ['lamentur', 76]], quote: 'Na escuridão, só eu enxergo.' },
  { id: 'e2', leader: 'Dante', title: 'Elite do Aço', type: 'metal', emoji: '⚙️', money: 9500,
    team: [['engrenix', 75], ['bigornado', 76], ['montaurus', 77], ['colossomo', 77], ['couracal', 78]], quote: 'O aço não dobra. Nem eu.' },
  { id: 'e3', leader: 'Íris', title: 'Elite da Luz', type: 'luz', emoji: '✨', money: 10000,
    team: [['petalis', 77], ['lumipteris', 78], ['serafinio', 79], ['solarys', 79], ['oraculon', 80]], quote: 'A luz revela todas as fraquezas.' },
  { id: 'e4', leader: 'Hector', title: 'Elite Dracônica', type: 'draco', emoji: '🐉', money: 11000,
    team: [['draquelon', 79], ['leviatar', 80], ['pyrodraco', 81], ['wyrmaro', 81], ['wyrmaro', 82]], quote: 'Dragões não conhecem a derrota.' },
  { id: 'champ', leader: 'Aurélio', title: 'Campeão de Primalis', type: 'neutro', emoji: '🏆', money: 20000,
    team: [['tempestor', 82], ['kitsunar', 83], ['tsunarca', 84], ['silvarok', 84], ['colossomo', 85], ['wyrmaro', 86]], quote: 'Chegou até aqui... Mostre por que merece o título!' }
];

// ── Cidades ──
// A cidade do jogador é definida pelas insígnias: sem insígnias está na 1ª, com 1 na 2ª, e assim por diante.
// Só se avança vencendo o ginásio da cidade atual. "cap" é o nível máximo dos primais que aparecem para ele
// (selvagens, aparições no canal e ovos misteriosos); acima disso, só treinando e batalhando (até o nível 120).
const CITIES = [
  { id: 'c1', name: 'Vila Pedregal', cap: 15, desc: 'Vilarejo de casas de pedra ao pé da serra, onde toda jornada começa.' },
  { id: 'c2', name: 'Porto Maresia', cap: 22, desc: 'Cais movimentado, cheiro de sal e barcos chegando de todo canto.' },
  { id: 'c3', name: 'Centelha', cap: 29, desc: 'Cidade de oficinas e torres de cobre que zumbem com eletricidade.' },
  { id: 'c4', name: 'Verdelume', cap: 35, desc: 'Ruas suspensas entre árvores gigantes iluminadas por vagalumes.' },
  { id: 'c5', name: 'Forte Bigorna', cap: 41, desc: 'Antiga fortaleza de ferreiros e lutadores, com arenas em cada praça.' },
  { id: 'c6', name: 'Vale Sussurro', cap: 47, desc: 'Vila envolta em névoa, cheia de lanternas e histórias de fantasmas.' },
  { id: 'c7', name: 'Brasárdea', cap: 53, desc: 'Cidade forjada na encosta do vulcão, de telhados vermelhos e fontes termais.' },
  { id: 'c8', name: 'Glacéria', cap: 59, desc: 'Cidadela de gelo eterno onde a aurora dança todas as noites.' },
  { id: 'c9', name: 'Cume da Liga', cap: 68, desc: 'O topo do continente. Aqui só chegam os treinadores com as 8 insígnias.' }
];

// ── Região 2: ginásios, Liga e cidades ──
const ARENAS_R2 = [
  { id: 'b1', leader: 'Ravi', title: 'O Surfista dos Ventos', type: 'vento', badge: 'Insígnia Brisa', emoji: '🌬️', money: 1500,
    team: [['bolsabico', 18], ['libelim', 19], ['libelumen', 20]], quote: 'Quem não sabe ler o vento, cai da prancha!' },
  { id: 'b2', leader: 'Jurema', title: 'A Curandeira do Mangue', type: 'toxina', badge: 'Insígnia Lodo', emoji: '🧪', money: 2400,
    team: [['turfim', 25], ['jarrim', 26], ['radicim', 26], ['nepentoso', 27]], quote: 'Todo remédio vira veneno na dose errada.' },
  { id: 'b3', leader: 'Zara', title: 'A Rainha das Dunas', type: 'terra', badge: 'Insígnia Duna', emoji: '🏜️', money: 3300,
    team: [['suricapitao', 32], ['ampulhorus', 33], ['dromedaurum', 34]], quote: 'A areia engole quem tem pressa.' },
  { id: 'b4', leader: 'Tainá', title: 'A Guardiã da Selva', type: 'flora', badge: 'Insígnia Cipó', emoji: '🌴', money: 4200,
    team: [['coqueirao', 38], ['orafolha', 39], ['capivarde', 39], ['devoranthea', 40]], quote: 'A selva sempre cobra o que é dela.' },
  { id: 'b5', leader: 'Caetano', title: 'O Barqueiro da Névoa', type: 'sombra', badge: 'Insígnia Névoa', emoji: '🌫️', money: 5100,
    team: [['iscalume', 44], ['mangrival', 45], ['umbrafel', 45], ['manguardiao', 46]], quote: 'No meu pântano, ninguém enxerga o próximo passo.' },
  { id: 'b6', leader: 'Nerina', title: 'A Mergulhadora do Abismo', type: 'mare', badge: 'Insígnia Pérola', emoji: '🫧', money: 6000,
    team: [['bagrao', 50], ['amonitarca', 51], ['medusombra', 51], ['hipocampeao', 52]], quote: 'Prenda a respiração. Vamos descer bem fundo.' },
  { id: 'b7', leader: 'Otto', title: 'O Engenheiro de Cobre', type: 'metal', badge: 'Insígnia Engrenagem', emoji: '⚙️', money: 6900,
    team: [['carrilhao', 56], ['ferromante', 57], ['dromedaurum', 57], ['magnetarca', 58]], quote: 'Cada máquina minha foi calculada para vencer a sua.' },
  { id: 'b8', leader: 'Valquíria', title: 'A Domadora do Céu Prismático', type: 'luz', badge: 'Insígnia Prisma', emoji: '🌈', money: 8000,
    team: [['alcegelo', 62], ['colibrisma', 63], ['carrilhao', 63], ['mantastral', 64], ['sirenor', 64]], quote: 'Minha luz se divide em sete. Você aguenta todas?' }
];
const LEAGUE_R2 = [
  { id: 'f1', leader: 'Lúcio', title: 'Elite dos Espectros', type: 'espectro', emoji: '👻', money: 9000,
    team: [['medusarca', 73], ['manguardiao', 74], ['boitara', 75], ['lamentur', 75], ['fatuomor', 76]], quote: 'Os mortos do mar me contam todos os seus segredos.' },
  { id: 'f2', leader: 'Yara', title: 'Elite do Trovão', type: 'raio', emoji: '⚡', money: 9500,
    team: [['libelectra', 75], ['voltenguia', 76], ['tempestalio', 77], ['orangtrovao', 77], ['libelectra', 78]], quote: 'Eu corro mais rápido que o seu pensamento.' },
  { id: 'f3', leader: 'Hana', title: 'Elite do Gelo Prismático', type: 'gelo', emoji: '❄️', money: 10000,
    team: [['alcegelo', 77], ['colibrisma', 78], ['glaciurso', 79], ['imperalto', 79], ['tsunarca', 80]], quote: 'Até a luz congela quando eu quero.' },
  { id: 'f4', leader: 'Rubi', title: 'Elite das Brasas', type: 'chama', emoji: '🔥', money: 11000,
    team: [['quatinferno', 79], ['guararubro', 80], ['curupyra', 81], ['corcelume', 81], ['boitara', 82]], quote: 'O arquipélago nasceu do fogo. E eu também.' },
  { id: 'champ2', leader: 'Marcela', title: 'Campeã do Arquipélago', type: 'neutro', emoji: '🏆', money: 22000,
    team: [['mantaurora', 82], ['capitania', 83], ['perolarca', 84], ['mantisabio', 84], ['tucanrei', 85], ['mantaurora', 86]], quote: 'Você atravessou o mar inteiro para chegar aqui. Agora vem a parte difícil.' }
];
const CITIES_R2 = [
  { id: 'd1', name: 'Porto Alvorada', cap: 15, desc: 'Vila de pescadores com casas coloridas, onde todo barco atraca primeiro.' },
  { id: 'd2', name: 'Raizal', cap: 22, desc: 'Palafitas sobre o mangue, ligadas por pontes de corda.' },
  { id: 'd3', name: 'Oásis Dourado', cap: 29, desc: 'Um oásis de palmeiras no meio das dunas, cheio de mercados de tecidos.' },
  { id: 'd4', name: 'Selvária', cap: 35, desc: 'Casas nas copas das árvores e elevadores de cipó.' },
  { id: 'd5', name: 'Brejo Lume', cap: 41, desc: 'Barcos-lanterna flutuam pelas ruas alagadas a noite inteira.' },
  { id: 'd6', name: 'Coralina', cap: 47, desc: 'Cidade sob uma cúpula de vidro no fundo do mar.' },
  { id: 'd7', name: 'Engrenópolis', cap: 53, desc: 'Fábricas de cobre e trens que nunca param de apitar.' },
  { id: 'd8', name: 'Cristália', cap: 59, desc: 'Torres de cristal que brilham com todas as cores ao amanhecer.' },
  { id: 'd9', name: 'Cume Estelar', cap: 68, desc: 'O topo do arquipélago, onde a Liga de Solmar espera os melhores treinadores.' }
];

// ── Regiões ──
// Cada região tem seu próprio progresso (moedas, itens, insígnias, Liga e primais). A seguinte é liberada
// ao vencer a Liga da anterior, e o treinador pode voltar a qualquer uma quando quiser.
const REGIONS = {
  r1: { id: 'r1', name: 'Continente de Primalis', short: 'Primalis', emoji: '🗺️', requires: null, zones: ZONES.filter(z => z.region === 'r1'), arenas: ARENAS, league: LEAGUE, cities: CITIES, champion: 'CAMPEÃO DE PRIMALIS',
    desc: 'Campos, florestas, vulcões e o Santuário Primordial. Onde toda jornada começa.' },
  r2: { id: 'r2', name: 'Arquipélago de Solmar', short: 'Solmar', emoji: '🏝️', requires: 'r1', zones: ZONES.filter(z => z.region === 'r2'), arenas: ARENAS_R2, league: LEAGUE_R2, cities: CITIES_R2, champion: 'CAMPEÃO DE SOLMAR',
    desc: 'Ilhas tropicais, dunas, selva, fundo do mar e o Ninho Estelar, com 70 primais que só vivem lá.' }
};
const REGION_LIST = Object.values(REGIONS);
const regionOf = t => REGIONS[typeof t === 'string' ? t : t?.region] || REGIONS.r1;
const ALL_ARENAS = REGION_LIST.flatMap(r => r.arenas);
const ALL_LEAGUE = REGION_LIST.flatMap(r => r.league);

const CHAMPION_CAP = 90;
const MAX_LEVEL = 120;
const cityOf = t => { const cs = regionOf(t).cities; return cs[Math.min(cs.length - 1, t?.badges?.length || 0)]; };
const levelCap = t => (t?.leagueWins ? CHAMPION_CAP : cityOf(t).cap);

const NPC_NAMES = ['Lia', 'Caio', 'Bruno', 'Duda', 'Rafa', 'Nina', 'Teo', 'Bia', 'Leo', 'Malu', 'Davi', 'Iara', 'Gael', 'Lara', 'Enzo', 'Cléo'];
const NPC_CLASSES = ['Aventureira', 'Pescador', 'Montanhista', 'Estudante', 'Domadora', 'Explorador', 'Mística', 'Lutador', 'Colecionador', 'Guarda-florestal'];

module.exports = { STAT_KEYS, STAT_NAMES, NATURES, ZONES, ZONE, ARENAS, LEAGUE, CITIES, REGIONS, REGION_LIST, regionOf, ALL_ARENAS, ALL_LEAGUE, CHAMPION_CAP, MAX_LEVEL, cityOf, levelCap, NPC_NAMES, NPC_CLASSES };
