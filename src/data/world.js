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
  { id: 'campos', name: 'Campos Iniciais', emoji: '🌾', badges: 0, levels: [2, 8], colors: ['#14532d', '#365314'], desc: 'Planícies tranquilas onde todo treinador começa sua jornada.',
    species: ['pipiu', 'roedin', 'casulim', 'florinha', 'lobisco', 'sombrin', 'kitsu', 'toxilho'],
    loot: [['baga_doce', 45], ['pao_mel', 20], ['capsula', 18], ['pocao', 15], ['cafe_forte', 5]] },
  { id: 'floresta', name: 'Floresta Sussurrante', emoji: '🌲', badges: 1, levels: [7, 15], colors: ['#052e16', '#14532d'], desc: 'Bosque antigo repleto de cogumelos brilhantes e ervas raras.',
    species: ['casulim', 'cogumelim', 'mosquix', 'florinha', 'toxilho', 'lobisco', 'kitsu', 'brotinho', 'cactinho', 'lumipteris'],
    loot: [['baga_doce', 40], ['pao_mel', 25], ['remedio', 10], ['super_capsula', 10], ['antidoto', 12], ['cristal_solar', 2]] },
  { id: 'cavernas', name: 'Cavernas de Cristal', emoji: '💎', badges: 2, levels: [12, 22], colors: ['#1e1b4b', '#312e81'], desc: 'Túneis iluminados por cristais que vibram com energia primal.',
    species: ['pedrisco', 'morceguito', 'cristalito', 'ferrugo', 'areio', 'brumelo', 'escamito', 'rochedo'],
    loot: [['pao_mel', 25], ['super_pocao', 15], ['super_capsula', 15], ['cristal_lunar', 3], ['cristal_glacial', 3], ['essencia_genetica', 1]] },
  { id: 'costa', name: 'Costa Coral', emoji: '🏝️', badges: 3, levels: [16, 26], colors: ['#0c4a6e', '#075985'], desc: 'Praias de areia branca e recifes vivos cheios de primais aquáticos.',
    species: ['escamim', 'pincal', 'coralino', 'polvix', 'gotinho', 'pipiu', 'ventarol'],
    loot: [['peixe_assado', 40], ['capsula_marinha', 12], ['super_pocao', 15], ['cristal_marinho', 4], ['doce_estelar', 4]] },
  { id: 'vulcao', name: 'Vulcão Rubro', emoji: '🌋', badges: 4, levels: [22, 32], colors: ['#450a0a', '#7c2d12'], desc: 'Forjas vulcânicas abandonadas com rios de lava e minérios raros.',
    species: ['areio', 'fagulho', 'punhito', 'bufador', 'pedrisco', 'ferrugo', 'duneiro', 'murrador', 'faiscol'],
    loot: [['ensopado', 25], ['hiper_pocao', 12], ['ultra_capsula', 8], ['cristal_igneo', 5], ['cristal_trovao', 4], ['pomada', 15]] },
  { id: 'pico', name: 'Pico Nevado', emoji: '🏔️', badges: 5, levels: [28, 38], colors: ['#0f172a', '#1e3a5f'], desc: 'Montanhas congeladas onde a nevasca nunca cessa.',
    species: ['gelinho', 'ventarol', 'noctivo', 'murrador', 'escamito', 'nevasko', 'tempestor'],
    loot: [['ensopado', 30], ['cafe_forte', 20], ['ultra_capsula', 10], ['cristal_glacial', 6], ['aquecedor', 15], ['amuleto_sorte', 2]] },
  { id: 'ruinas', name: 'Ruínas Sombrias', emoji: '🏛️', badges: 6, levels: [32, 44], colors: ['#1c1917', '#3b0764'], desc: 'Templos esquecidos onde espíritos guardam relíquias antigas.',
    species: ['brumelo', 'assombro', 'sombrin', 'umbrafel', 'sonhito', 'hipnoz', 'bonequim', 'lobravo', 'lumen', 'kitsu'],
    loot: [['ensopado', 25], ['capsula_crepuscular', 12], ['hiper_pocao', 12], ['cristal_lunar', 6], ['reviver', 8], ['essencia_genetica', 2], ['pergaminho_temperamento', 1]] },
  { id: 'ceu', name: 'Céu Tempestuoso', emoji: '⛈️', badges: 7, levels: [38, 50], colors: ['#172554', '#1e1b4b'], desc: 'Ilhas flutuantes cercadas por tempestades eternas.',
    species: ['tempestor', 'voltarde', 'aureol', 'draquelon', 'mosquix', 'engrenix', 'lumipteris', 'noctivo'],
    loot: [['banquete', 15], ['ultra_capsula', 15], ['pocao_maxima', 8], ['cristal_trovao', 6], ['cristal_solar', 6], ['fruto_ancestral', 2]] },
  { id: 'santuario', name: 'Santuário Primordial', emoji: '🌌', badges: 8, levels: [48, 62], colors: ['#020617', '#4c1d95'], desc: 'O lugar onde os primeiros primais nasceram. Lendas caminham por aqui.',
    species: ['wyrmaro', 'oraculon', 'lamentur', 'solarys', 'kitsunar', 'leviatar', 'montaurus', 'colossomo', 'ignivar', 'abyssor', 'fulgurax', 'terranox'],
    loot: [['banquete', 20], ['pocao_maxima', 12], ['reviver_max', 4], ['fruto_ancestral', 5], ['essencia_genetica', 4], ['capsula_mestra', 0.3], ['ovo_misterioso', 2]] }
];
const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));

// Espécies novas (species_more.js): a forma base vai para a zona de origem; formas evoluídas vão para a
// primeira zona, a partir da de origem, cujo nível máximo alcança o nível em que evoluem.
{
  const { HABITAT = [] } = require('./species');
  for (const [from, id, need] of HABITAT) {
    const start = Math.max(0, ZONES.findIndex(z => z.id === from));
    const zone = need ? ZONES.slice(start).find(z => z.levels[1] >= need) || ZONES[ZONES.length - 1] : ZONES[start];
    if (!zone.species.includes(id)) zone.species.push(id);
  }
  // lendários que não estão em nenhuma zona aparecem no Santuário (os míticos só por evento/painel)
  const { SPECIES } = require('./species');
  const placed = new Set(ZONES.flatMap(z => z.species));
  for (const sp of Object.values(SPECIES)) if (sp.rarity === 'lendario' && !placed.has(sp.id)) ZONE.santuario.species.push(sp.id);
}

// ── Arenas ──
const ARENAS = [
  { id: 'a1', leader: 'Tobias', title: 'O Muro de Pedra', type: 'terra', badge: 'Insígnia Rocha', emoji: '🪨', money: 1500,
    team: [['pedrisco', 11], ['areio', 12], ['rochedo', 14]], quote: 'Minha defesa é inabalável. Quero ver você me derrubar!' },
  { id: 'a2', leader: 'Marina', title: 'A Senhora das Marés', type: 'mare', badge: 'Insígnia Onda', emoji: '🌊', money: 2400,
    team: [['escamim', 16], ['pincal', 17], ['coralino', 18], ['marolha', 20]], quote: 'O mar é calmo até a tempestade chegar.' },
  { id: 'a3', leader: 'Volt', title: 'O Relâmpago Vivo', type: 'raio', badge: 'Insígnia Faísca', emoji: '⚡', money: 3300,
    team: [['faiscol', 23], ['engrenix', 24], ['voltarde', 26]], quote: 'Pisque e você já perdeu!' },
  { id: 'a4', leader: 'Flora', title: 'A Jardineira Silenciosa', type: 'flora', badge: 'Insígnia Raiz', emoji: '🌿', money: 4200,
    team: [['fungaris', 29], ['cactuspina', 30], ['petalis', 31], ['ramagem', 32]], quote: 'Toda semente carrega a força de uma floresta.' },
  { id: 'a5', leader: 'Kaio', title: 'O Punho de Ferro', type: 'bruto', badge: 'Insígnia Punho', emoji: '👊', money: 5100,
    team: [['murrador', 35], ['lobravo', 35], ['bufador', 36], ['colossomo', 38]], quote: 'Sem atalhos. Só treino, suor e força!' },
  { id: 'a6', leader: 'Selene', title: 'A Vidente Pálida', type: 'espectro', badge: 'Insígnia Véu', emoji: '👻', money: 6000,
    team: [['assombro', 40], ['hipnoz', 41], ['bonequim', 42], ['lamentur', 44]], quote: 'Eu já vi como esta batalha termina...' },
  { id: 'a7', leader: 'Ignis', title: 'O Coração do Vulcão', type: 'chama', badge: 'Insígnia Brasa', emoji: '🔥', money: 6900,
    team: [['duneiro', 46], ['labareon', 47], ['solarys', 48], ['pyrodraco', 50]], quote: 'Minha chama queima mais forte que a sua determinação?' },
  { id: 'a8', leader: 'Boreal', title: 'A Aurora Congelada', type: 'gelo', badge: 'Insígnia Aurora', emoji: '❄️', money: 8000,
    team: [['nevasko', 52], ['tsunarca', 53], ['leviatar', 53], ['draquelon', 54], ['wyrmaro', 56]], quote: 'Apenas os mais frios de mente chegam à Liga.' }
];
const LEAGUE = [
  { id: 'e1', leader: 'Morgana', title: 'Elite das Sombras', type: 'sombra', emoji: '🌑', money: 9000,
    team: [['umbrafel', 58], ['pecanhar', 58], ['polvix', 59], ['cactuspina', 59], ['lamentur', 61]], quote: 'Na escuridão, só eu enxergo.' },
  { id: 'e2', leader: 'Dante', title: 'Elite do Aço', type: 'metal', emoji: '⚙️', money: 9500,
    team: [['engrenix', 60], ['cristalito', 60], ['montaurus', 61], ['colossomo', 61], ['couracal', 62]], quote: 'O aço não dobra. Nem eu.' },
  { id: 'e3', leader: 'Íris', title: 'Elite da Luz', type: 'luz', emoji: '✨', money: 10000,
    team: [['petalis', 62], ['lumipteris', 62], ['bonequim', 63], ['solarys', 63], ['oraculon', 65]], quote: 'A luz revela todas as fraquezas.' },
  { id: 'e4', leader: 'Hector', title: 'Elite Dracônica', type: 'draco', emoji: '🐉', money: 11000,
    team: [['draquelon', 64], ['leviatar', 65], ['pyrodraco', 65], ['wyrmaro', 66], ['wyrmaro', 67]], quote: 'Dragões não conhecem a derrota.' },
  { id: 'champ', leader: 'Aurélio', title: 'Campeão de Primalis', type: 'neutro', emoji: '🏆', money: 20000,
    team: [['tempestor', 68], ['kitsunar', 68], ['tsunarca', 69], ['silvarok', 69], ['colossomo', 70], ['wyrmaro', 72]], quote: 'Chegou até aqui... Mostre por que merece o título!' }
];

// ── Cidades ──
// A cidade do jogador é definida pelas insígnias: sem insígnias está na 1ª, com 1 na 2ª, e assim por diante.
// Só se avança vencendo o ginásio da cidade atual. "cap" é o nível máximo dos primais que aparecem para ele
// (selvagens, aparições no canal e ovos misteriosos); acima disso, só treinando e batalhando (até o nível 120).
const CITIES = [
  { id: 'c1', name: 'Vila Pedregal', cap: 5, desc: 'Vilarejo de casas de pedra ao pé da serra, onde toda jornada começa.' },
  { id: 'c2', name: 'Porto Maresia', cap: 12, desc: 'Cais movimentado, cheiro de sal e barcos chegando de todo canto.' },
  { id: 'c3', name: 'Centelha', cap: 20, desc: 'Cidade de oficinas e torres de cobre que zumbem com eletricidade.' },
  { id: 'c4', name: 'Verdelume', cap: 28, desc: 'Ruas suspensas entre árvores gigantes iluminadas por vagalumes.' },
  { id: 'c5', name: 'Forte Bigorna', cap: 36, desc: 'Antiga fortaleza de ferreiros e lutadores, com arenas em cada praça.' },
  { id: 'c6', name: 'Vale Sussurro', cap: 45, desc: 'Vila envolta em névoa, cheia de lanternas e histórias de fantasmas.' },
  { id: 'c7', name: 'Brasárdea', cap: 55, desc: 'Cidade forjada na encosta do vulcão, de telhados vermelhos e fontes termais.' },
  { id: 'c8', name: 'Glacéria', cap: 65, desc: 'Cidadela de gelo eterno onde a aurora dança todas as noites.' },
  { id: 'c9', name: 'Cume da Liga', cap: 75, desc: 'O topo do continente. Aqui só chegam os treinadores com as 8 insígnias.' }
];
const CHAMPION_CAP = 85;
const MAX_LEVEL = 120;
const cityOf = t => CITIES[Math.min(CITIES.length - 1, t?.badges?.length || 0)];
const levelCap = t => (t?.leagueWins ? CHAMPION_CAP : cityOf(t).cap);

const NPC_NAMES = ['Lia', 'Caio', 'Bruno', 'Duda', 'Rafa', 'Nina', 'Teo', 'Bia', 'Leo', 'Malu', 'Davi', 'Iara', 'Gael', 'Lara', 'Enzo', 'Cléo'];
const NPC_CLASSES = ['Aventureira', 'Pescador', 'Montanhista', 'Estudante', 'Domadora', 'Explorador', 'Mística', 'Lutador', 'Colecionador', 'Guarda-florestal'];

module.exports = { STAT_KEYS, STAT_NAMES, NATURES, ZONES, ZONE, ARENAS, LEAGUE, CITIES, CHAMPION_CAP, MAX_LEVEL, cityOf, levelCap, NPC_NAMES, NPC_CLASSES };
