'use strict';
// Espécies do Primalis (os ids ficam fixos para não quebrar os primais salvos; só os nomes mudaram). base = [PV, Ataque, Defesa, Atq. Esp., Def. Esp., Velocidade]
// evo: { to, level } | { to, item } | { to, trade: true }
// female: proporção de fêmeas (0-1) ou null para sem gênero | egg: grupo de criação ('indef' = não procria)
const SPECIES = {};
const ORDER = [];
const RARITY_DEFAULTS = {
  comum: { catchRate: 200, xp: 55 },
  incomum: { catchRate: 120, xp: 120 },
  raro: { catchRate: 60, xp: 170 },
  epico: { catchRate: 45, xp: 200 },
  lendario: { catchRate: 3, xp: 300 },
  mitico: { catchRate: 3, xp: 320 },
  ultramitico: { catchRate: 3, xp: 340 },
  celestial: { catchRate: 3, xp: 360 }
};

function S(id, name, emoji, types, base, opts = {}) {
  const rarity = opts.rarity || 'comum';
  const d = RARITY_DEFAULTS[rarity];
  SPECIES[id] = {
    id,
    num: ORDER.length + 1,
    name,
    emoji,
    types,
    base: { hp: base[0], atk: base[1], def: base[2], spa: base[3], spd: base[4], spe: base[5] },
    rarity,
    catchRate: opts.catchRate ?? d.catchRate,
    xp: opts.xp ?? d.xp,
    growth: opts.growth || 'medio',
    evo: opts.evo || null,
    egg: opts.egg || 'campo',
    female: opts.female === undefined ? 0.5 : opts.female,
    yield: opts.yield || { hp: 1 },
    hatchMinutes: opts.hatchMinutes || ({ comum: 30, incomum: 60, raro: 90, epico: 150 }[rarity] || 180),
    signature: opts.signature || [],
    starter: !!opts.starter,
    region: opts.region || 'r1',
    desc: opts.desc || ''
  };
  ORDER.push(id);
}

// ── Iniciais ───────────────────────────────────────────────
S('fagulho', 'Chamusko', '🦎', ['chama'], [39, 52, 43, 60, 50, 65], { rarity: 'epico', starter: true, growth: 'medio_lento', evo: { to: 'labareon', level: 16 }, egg: 'dragao', female: 0.125, yield: { spe: 1 }, desc: 'Um pequeno lagarto cuja cauda nunca para de soltar faíscas. Quando está feliz, as faíscas ficam azuladas.' });
S('labareon', 'Brasilisco', '🦎', ['chama'], [58, 64, 58, 80, 65, 80], { rarity: 'epico', growth: 'medio_lento', evo: { to: 'pyrodraco', level: 36 }, egg: 'dragao', female: 0.125, yield: { spa: 1, spe: 1 }, desc: 'Suas escamas acumulam calor durante o dia e brilham como brasas à noite.' });
S('pyrodraco', 'Vulcanagon', '🐲', ['chama', 'draco'], [78, 90, 78, 109, 85, 100], { rarity: 'epico', growth: 'medio_lento', egg: 'dragao', female: 0.125, yield: { spa: 3 }, desc: 'Dizem que seu rugido acende vulcões adormecidos. Só luta contra oponentes dignos.' });
S('gotinho', 'Pingolé', '🐸', ['mare'], [44, 48, 65, 50, 64, 43], { rarity: 'epico', starter: true, growth: 'medio_lento', evo: { to: 'marolha', level: 16 }, egg: 'agua', female: 0.125, yield: { def: 1 }, desc: 'Vive em poças de chuva e guarda uma gota cristalina na testa como amuleto.' });
S('marolha', 'Marulhão', '🐸', ['mare'], [59, 63, 80, 65, 80, 58], { rarity: 'epico', growth: 'medio_lento', evo: { to: 'tsunarca', level: 36 }, egg: 'agua', female: 0.125, yield: { def: 1, spd: 1 }, desc: 'Consegue criar pequenas ondas batendo as patas na água, surfando sobre elas.' });
S('tsunarca', 'Tsunarca', '🐋', ['mare', 'gelo'], [79, 83, 100, 85, 105, 88], { rarity: 'epico', growth: 'medio_lento', egg: 'agua', female: 0.125, yield: { spd: 3 }, desc: 'Monarca dos mares gelados. Sua carapaça congela a água ao redor quando se irrita.' });
S('brotinho', 'Sementico', '🌱', ['flora'], [45, 49, 49, 65, 65, 45], { rarity: 'epico', starter: true, growth: 'medio_lento', evo: { to: 'ramagem', level: 16 }, egg: 'planta', female: 0.125, yield: { spa: 1 }, desc: 'Uma semente que criou pernas. Absorve a luz do sol para crescer mais rápido.' });
S('ramagem', 'Folhaguardo', '🌿', ['flora'], [60, 62, 63, 80, 80, 60], { rarity: 'epico', growth: 'medio_lento', evo: { to: 'silvarok', level: 36 }, egg: 'planta', female: 0.125, yield: { spa: 1, spd: 1 }, desc: 'Os galhos em suas costas florescem a cada estação, mudando de cor.' });
S('silvarok', 'Silvarok', '🌳', ['flora', 'terra'], [85, 100, 100, 90, 90, 75], { rarity: 'epico', growth: 'medio_lento', egg: 'planta', female: 0.125, yield: { atk: 2, def: 1 }, desc: 'Um guardião ancestral das florestas, com raízes que alcançam as profundezas da terra.' });

// ── Comuns e linhas evolutivas ─────────────────────────────
S('pipiu', 'Assobiu', '🐤', ['neutro', 'vento'], [40, 45, 40, 35, 35, 56], { evo: { to: 'ventarol', level: 18 }, egg: 'voo', yield: { spe: 1 }, growth: 'medio_lento', desc: 'Canta ao amanhecer em bandos tão barulhentos que acordam vilarejos inteiros.' });
S('ventarol', 'Rajadeiro', '🐦', ['neutro', 'vento'], [63, 60, 55, 50, 50, 71], { rarity: 'incomum', evo: { to: 'tempestor', level: 36 }, egg: 'voo', yield: { spe: 2 }, growth: 'medio_lento', desc: 'Patrulha seu território planando em correntes de ar quente.' });
S('tempestor', 'Tempestor', '🦅', ['vento'], [83, 90, 75, 70, 70, 101], { rarity: 'raro', egg: 'voo', yield: { spe: 3 }, growth: 'medio_lento', desc: 'Suas asas geram ventos capazes de mudar o rumo das nuvens.' });
S('roedin', 'Mordisco', '🐭', ['neutro'], [30, 56, 35, 25, 35, 72], { evo: { to: 'roedaz', level: 20 }, yield: { spe: 1 }, growth: 'rapido', desc: 'Rói qualquer coisa que encontra. Seus dentes nunca param de crescer.' });
S('roedaz', 'Ratazor', '🐀', ['neutro'], [55, 81, 60, 50, 70, 97], { rarity: 'incomum', yield: { spe: 2 }, growth: 'rapido', desc: 'Astuto e veloz, rouba frutas dos acampamentos sem ser visto.' });
S('casulim', 'Casulino', '🐛', ['flora'], [45, 30, 50, 30, 50, 40], { evo: { to: 'lumipteris', level: 10 }, egg: 'inseto', yield: { def: 1 }, growth: 'rapido', desc: 'Enrola-se em folhas para dormir. Ao evoluir, rompe o casulo com um clarão.' });
S('lumipteris', 'Lumiposa', '🦋', ['luz', 'vento'], [60, 45, 50, 90, 80, 70], { rarity: 'incomum', egg: 'inseto', yield: { spa: 2, spd: 1 }, growth: 'rapido', desc: 'O pó de suas asas brilha no escuro e guia viajantes perdidos.' });
S('faiscol', 'Bochechispa', '🐹', ['raio'], [35, 55, 40, 50, 50, 90], { rarity: 'incomum', evo: { to: 'voltarde', item: 'cristal_trovao' }, yield: { spe: 2 }, desc: 'Armazena eletricidade nas bochechas fofas e descarrega quando é abraçado com força.' });
S('voltarde', 'Voltaposa', '🦊', ['raio'], [60, 90, 55, 90, 80, 110], { rarity: 'raro', yield: { spe: 3 }, desc: 'Corre tão rápido que deixa um rastro de faíscas por onde passa.' });
S('pedrisco', 'Cascalhote', '🪨', ['terra'], [40, 80, 100, 30, 30, 20], { evo: { to: 'rochedo', level: 25 }, egg: 'mineral', yield: { def: 1 }, growth: 'medio_lento', desc: 'Confundido com pedras comuns, adora tirar sonecas à beira de trilhas.' });
S('rochedo', 'Penhascudo', '⛰️', ['terra'], [55, 95, 115, 45, 45, 35], { rarity: 'incomum', evo: { to: 'montaurus', level: 40 }, egg: 'mineral', yield: { def: 2 }, growth: 'medio_lento', desc: 'Rola montanha abaixo para se locomover, sem se importar com o que esmaga.' });
S('montaurus', 'Montaurus', '🗿', ['terra', 'metal'], [80, 120, 130, 55, 65, 45], { rarity: 'raro', egg: 'mineral', yield: { def: 3 }, growth: 'medio_lento', desc: 'Seu corpo é revestido por veios de minério. Mineradores o seguem em busca de metais raros.' });
S('toxilho', 'Peçonhinha', '🐍', ['toxina'], [40, 50, 40, 40, 40, 50], { evo: { to: 'pecanhar', level: 28 }, yield: { atk: 1 }, desc: 'Esconde-se entre raízes e morde tornozelos distraídos.' });
S('pecanhar', 'Serpeçonha', '🐍', ['toxina', 'sombra'], [70, 85, 70, 80, 70, 85], { rarity: 'incomum', yield: { atk: 2 }, desc: 'Seu veneno muda de cor conforme seu humor. O roxo é o mais perigoso.' });
S('brumelo', 'Neblinho', '🌫️', ['espectro'], [30, 35, 30, 100, 35, 80], { rarity: 'incomum', evo: { to: 'assombro', level: 25 }, egg: 'amorfo', yield: { spa: 1 }, growth: 'medio_lento', desc: 'Uma névoa viva que se forma em noites frias e sem lua.' });
S('assombro', 'Arrepio', '👻', ['espectro'], [45, 50, 45, 115, 55, 95], { rarity: 'raro', evo: { to: 'lamentur', trade: true }, egg: 'amorfo', yield: { spa: 2 }, growth: 'medio_lento', desc: 'Atravessa paredes para pregar peças. Ri com um som de vento entre as frestas.' });
S('lamentur', 'Lamúrion', '💀', ['espectro', 'sombra'], [60, 65, 60, 130, 75, 110], { rarity: 'epico', egg: 'amorfo', yield: { spa: 3 }, growth: 'medio_lento', desc: 'Dizem que seu lamento anuncia a chegada do inverno.' });
S('gelinho', 'Floquinho', '⛄', ['gelo'], [50, 50, 50, 50, 50, 50], { rarity: 'incomum', evo: { to: 'nevasko', item: 'cristal_glacial' }, egg: 'campo', yield: { hp: 1 }, desc: 'Nasce da primeira neve do ano. Derrete de vergonha quando elogiado.' });
S('nevasko', 'Avalanchio', '🌨️', ['gelo', 'vento'], [80, 70, 80, 100, 90, 80], { rarity: 'raro', egg: 'campo', yield: { spa: 2 }, desc: 'Cavalga nevascas e congela lagos inteiros com um único sopro.' });
S('punhito', 'Jabito', '🥊', ['bruto'], [70, 80, 50, 35, 35, 35], { evo: { to: 'murrador', level: 28 }, egg: 'humanoide', female: 0.25, yield: { atk: 1 }, growth: 'medio_lento', desc: 'Treina socando troncos todos os dias desde que nasce.' });
S('murrador', 'Cruzadão', '💪', ['bruto'], [80, 100, 70, 50, 60, 45], { rarity: 'incomum', evo: { to: 'colossomo', level: 40 }, egg: 'humanoide', female: 0.25, yield: { atk: 2 }, growth: 'medio_lento', desc: 'Desafia qualquer um para uma queda de braço. Nunca aceita perder.' });
S('colossomo', 'Nocauteon', '🦾', ['bruto', 'metal'], [90, 130, 80, 65, 85, 55], { rarity: 'raro', egg: 'humanoide', female: 0.25, yield: { atk: 3 }, growth: 'medio_lento', desc: 'Seus punhos foram endurecidos até virarem aço. Um golpe parte rochedos ao meio.' });
S('sonhito', 'Cochilo', '💤', ['mente'], [25, 20, 15, 105, 55, 90], { rarity: 'incomum', evo: { to: 'hipnoz', level: 16 }, egg: 'humanoide', yield: { spa: 1 }, growth: 'medio_lento', desc: 'Dorme 18 horas por dia e passeia pelos sonhos de quem estiver por perto.' });
S('hipnoz', 'Espiralmo', '🌀', ['mente'], [40, 35, 30, 120, 70, 105], { rarity: 'raro', evo: { to: 'oraculon', trade: true }, egg: 'humanoide', yield: { spa: 2 }, growth: 'medio_lento', desc: 'Seus olhos em espiral hipnotizam quem os encara por mais de três segundos.' });
S('oraculon', 'Oraculon', '🧿', ['mente', 'luz'], [55, 50, 45, 135, 95, 120], { rarity: 'epico', egg: 'humanoide', yield: { spa: 3 }, growth: 'medio_lento', desc: 'Prevê eventos com minutos de antecedência. Raramente erra.' });
S('sombrin', 'Breuzinho', '🐈‍⬛', ['sombra'], [45, 60, 40, 50, 40, 65], { evo: { to: 'umbrafel', level: 30 }, yield: { spe: 1 }, desc: 'Some nas sombras quando assustado. Só seus olhos amarelos permanecem visíveis.' });
S('umbrafel', 'Umbrafel', '🐆', ['sombra'], [75, 95, 70, 80, 70, 100], { rarity: 'raro', yield: { atk: 1, spe: 1 }, desc: 'Caçador noturno silencioso. Suas manchas formam constelações.' });
S('lumen', 'Pavio', '🕯️', ['luz'], [35, 30, 40, 60, 55, 50], { rarity: 'incomum', evo: { to: 'aureol', level: 20 }, egg: 'amorfo', yield: { spa: 1 }, desc: 'Uma pequena chama de luz que flutua e aquece quem está sozinho.' });
S('aureol', 'Auréolo', '💫', ['luz'], [55, 45, 60, 85, 80, 70], { rarity: 'raro', evo: { to: 'solarys', item: 'cristal_solar' }, egg: 'amorfo', yield: { spa: 2 }, desc: 'Gira em órbita ao redor de pessoas bondosas, iluminando seu caminho.' });
S('solarys', 'Solarys', '☀️', ['luz', 'chama'], [75, 70, 80, 115, 100, 85], { rarity: 'epico', egg: 'amorfo', yield: { spa: 3 }, desc: 'Um pequeno sol vivo. Lendas dizem que um deles iniciou o primeiro amanhecer.' });
S('ferrugo', 'Ferruginho', '🔩', ['metal'], [50, 65, 85, 35, 40, 45], { evo: { to: 'engrenix', level: 30 }, egg: 'mineral', female: null, yield: { def: 1 }, desc: 'Encontrado em ferros-velhos. Alimenta-se de parafusos soltos.' });
S('engrenix', 'Engrenix', '⚙️', ['metal', 'raio'], [70, 90, 110, 85, 70, 65], { rarity: 'raro', egg: 'mineral', female: null, yield: { def: 2 }, desc: 'Suas engrenagens giram gerando eletricidade suficiente para uma cidade pequena.' });
S('escamito', 'Wyrmelo', '🦖', ['draco'], [45, 64, 45, 50, 50, 50], { rarity: 'raro', evo: { to: 'draquelon', level: 30 }, egg: 'dragao', growth: 'lento', yield: { atk: 1 }, desc: 'Raramente visto. Vive em cavernas profundas sonhando em voar.' });
S('draquelon', 'Draquelon', '🐊', ['draco'], [61, 84, 65, 70, 70, 70], { rarity: 'epico', evo: { to: 'wyrmaro', level: 55 }, egg: 'dragao', growth: 'lento', yield: { atk: 2 }, desc: 'Suas asas ainda são pequenas demais, mas ele treina saltos dos penhascos.' });
S('wyrmaro', 'Wyrmaro', '🐉', ['draco', 'vento'], [91, 134, 95, 100, 100, 80], { rarity: 'epico', egg: 'dragao', growth: 'lento', yield: { atk: 3 }, desc: 'Um dragão majestoso que cruza o mundo em um único dia. Protege quem o respeita.' });
S('cogumelim', 'Esporim', '🍄', ['flora', 'toxina'], [35, 70, 55, 45, 55, 25], { evo: { to: 'fungaris', level: 24 }, egg: 'planta', yield: { atk: 1 }, desc: 'Solta esporos que dão sono quando é pisado.' });
S('fungaris', 'Fungaris', '🍄', ['flora', 'toxina'], [60, 95, 80, 60, 80, 30], { rarity: 'incomum', egg: 'planta', yield: { atk: 2 }, desc: 'Forma colônias que se comunicam pelas raízes da floresta inteira.' });
S('pincal', 'Beliscão', '🦀', ['mare', 'terra'], [30, 105, 90, 25, 25, 50], { evo: { to: 'couracal', item: 'cristal_marinho' }, egg: 'agua', yield: { atk: 1 }, desc: 'Suas pinças são fortes o bastante para quebrar conchas de um só golpe.' });
S('couracal', 'Couraçal', '🦞', ['mare', 'terra'], [55, 130, 115, 50, 50, 75], { rarity: 'raro', egg: 'agua', yield: { atk: 2 }, desc: 'Sua carapaça endurecida pelo sal resiste até a ondas de tempestade.' });
S('escamim', 'Lambarim', '🐟', ['mare'], [20, 10, 55, 15, 20, 80], { evo: { to: 'leviatar', level: 25 }, egg: 'agua', growth: 'lento', yield: { spe: 1 }, desc: 'Considerado o mais fraco dos peixes. Mas os sábios dizem para nunca subestimá-lo.' });
S('leviatar', 'Leviatar', '🐍', ['mare', 'draco'], [95, 125, 79, 60, 100, 81], { rarity: 'epico', egg: 'agua', growth: 'lento', yield: { atk: 2 }, desc: 'A fúria contida de gerações explode em ondas colossais.' });
S('areio', 'Espinhareia', '🦔', ['terra'], [50, 75, 85, 20, 30, 40], { evo: { to: 'duneiro', item: 'cristal_igneo' }, yield: { def: 1 }, desc: 'Enterra-se na areia quente para dormir com apenas os espinhos para fora.' });
S('duneiro', 'Escaldunas', '🦂', ['terra', 'chama'], [75, 100, 110, 45, 55, 65], { rarity: 'raro', yield: { def: 2 }, desc: 'Vive em desertos vulcânicos. Seus espinhos ficam incandescentes em combate.' });
S('morceguito', 'Morcegote', '🦇', ['vento', 'sombra'], [40, 45, 35, 30, 40, 55], { evo: { to: 'noctivo', level: 22 }, egg: 'voo', yield: { spe: 1 }, desc: 'Pendura-se de cabeça para baixo em cavernas e só sai em noites nubladas.' });
S('noctivo', 'Noctívago', '🦇', ['vento', 'sombra'], [75, 80, 70, 65, 75, 90], { rarity: 'incomum', egg: 'voo', yield: { spe: 2 }, desc: 'Navega no escuro total ouvindo o eco do próprio voo.' });
S('florinha', 'Petalina', '🌸', ['luz', 'flora'], [40, 35, 45, 55, 60, 45], { evo: { to: 'petalis', item: 'cristal_solar' }, egg: 'planta', female: 0.75, yield: { spd: 1 }, desc: 'Dança com o vento espalhando pétalas perfumadas.' });
S('petalis', 'Florália', '🌺', ['luz', 'flora'], [75, 60, 75, 100, 105, 65], { rarity: 'raro', egg: 'planta', female: 0.75, yield: { spd: 2 }, desc: 'Seu perfume acalma até os primais mais agressivos.' });
S('kitsu', 'Caudim', '🦊', ['neutro'], [55, 55, 50, 45, 65, 55], { rarity: 'raro', evo: { to: 'kitsunar', item: 'cristal_lunar' }, yield: { spd: 1 }, desc: 'Uma raposinha curiosa que segue viajantes por dias apenas para observá-los.' });
S('kitsunar', 'Kitsunar', '🦊', ['espectro', 'mente'], [65, 60, 60, 110, 95, 110], { rarity: 'epico', yield: { spa: 2 }, desc: 'Banhado pela lua cheia, ganhou caudas etéreas que ilusionam seus inimigos.' });
S('cactinho', 'Espinhito', '🌵', ['flora'], [50, 85, 40, 85, 40, 35], { evo: { to: 'cactuspina', level: 32 }, egg: 'planta', yield: { atk: 1 }, desc: 'Guarda água por semanas. Abraçá-lo não é uma boa ideia.' });
S('cactuspina', 'Espantacacto', '🌵', ['flora', 'sombra'], [70, 115, 60, 115, 60, 55], { rarity: 'raro', egg: 'planta', yield: { atk: 1, spa: 1 }, desc: 'Vagueia pelo deserto à noite como um espantalho sombrio.' });
S('lobisco', 'Uivinho', '🐺', ['sombra'], [35, 55, 35, 30, 30, 35], { evo: { to: 'lobravo', level: 18 }, yield: { atk: 1 }, desc: 'Uiva para a lua minguante. Muito leal à sua matilha.' });
S('lobravo', 'Lobravo', '🐺', ['sombra', 'bruto'], [70, 90, 70, 60, 60, 70], { rarity: 'incomum', yield: { atk: 2 }, desc: 'Líder de matilha que enfrenta qualquer ameaça de frente.' });

// ── Novas linhas evolutivas (species_more.js) ──
const more = require('./species_more');
const HABITAT = more.register(S);

// ── Lendários e míticos originais ──────────────────────────
S('ignivar', 'Ignivar', '🔥', ['chama', 'luz'], [100, 120, 90, 130, 100, 100], { rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { spa: 3 }, signature: [[1, 'ignicao_primordial']], desc: 'Guardião do fogo primordial. Sua chama nunca se apagou desde o início dos tempos.' });
S('abyssor', 'Abyssor', '🌊', ['mare', 'sombra'], [100, 100, 100, 130, 110, 100], { rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { spd: 3 }, signature: [[1, 'abismo_total']], desc: 'Habita as fossas mais profundas. Quando desperta, os oceanos escurecem.' });
S('fulgurax', 'Fulgurax', '⚡', ['raio', 'vento'], [90, 95, 90, 135, 100, 130], { rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { spe: 3 }, signature: [[1, 'trovao_celeste']], desc: 'Nasce do relâmpago e viaja dentro das tempestades mais violentas.' });
S('terranox', 'Terranox', '🌋', ['terra', 'draco'], [110, 140, 120, 90, 90, 90], { rarity: 'lendario', growth: 'lento', egg: 'indef', female: null, yield: { atk: 3 }, signature: [[1, 'fenda_tectonica']], desc: 'Dizem que os continentes são as escamas que ele deixou para trás.' });
S('aethelion', 'Aethelion', '🌌', ['mente', 'luz'], [100, 100, 100, 120, 120, 120], { rarity: 'mitico', growth: 'lento', egg: 'indef', female: null, yield: { hp: 1, spa: 1, spd: 1 }, signature: [[1, 'aurora_eterna'], [1, 'mente_absoluta']], desc: 'A origem de todos os primais. Poucos acreditam que realmente exista.' });

// ── Ultra mítico e celestial (só por evento ou pelo painel) ─
S('cosmyrax', 'Cosmyrax', '🐉', ['draco', 'mente'], [105, 125, 100, 135, 105, 110], { rarity: 'ultramitico', growth: 'lento', egg: 'indef', female: null, yield: { atk: 1, spa: 2 }, desc: 'Dragão das galáxias, coberto de armadura dourada. Planetas giram em volta dele como luas obedientes.' });
S('seraphyx', 'Seraphyx', '🕊️', ['luz', 'vento', 'neutro', 'chama', 'mare', 'flora', 'raio', 'gelo', 'terra', 'toxina', 'mente', 'sombra', 'espectro', 'bruto', 'metal', 'draco'], [110, 110, 110, 140, 130, 120], { rarity: 'celestial', growth: 'lento', egg: 'indef', female: null, yield: { hp: 1, spa: 1, spd: 1 }, desc: 'A ave celestial de luz pura, dona de todos os elementos. Sua aura é tão intensa que a noite vira dia por onde ela passa.' });

// ── Região 2: Arquipélago de Solmar (no fim do Códex, para não mudar a numeração anterior) ──
const r2 = require('./species_r2');
HABITAT.push(...r2.register(S));
r2.registerLegends(S, (zone, id, need = 0) => HABITAT.push([zone, id, need]));

// pré-evolução (para ovos)
const PREVO = {};
for (const sp of Object.values(SPECIES)) if (sp.evo) PREVO[sp.evo.to] = sp.id;
function baseForm(id) { let cur = id; while (PREVO[cur]) cur = PREVO[cur]; return cur; }

const RARITY = {
  comum: { name: 'Comum', emoji: '⚪', weight: 60, color: 0x9ca3af },
  incomum: { name: 'Incomum', emoji: '🟢', weight: 25, color: 0x22c55e },
  raro: { name: 'Raro', emoji: '🔵', weight: 10, color: 0x3b82f6 },
  epico: { name: 'Épico', emoji: '🟣', weight: 4, color: 0xa855f7 },
  lendario: { name: 'Lendário', emoji: '🟡', weight: 0.6, color: 0xf59e0b },
  mitico: { name: 'Mítico', emoji: '🌈', weight: 0, color: 0xf472b6 },
  ultramitico: { name: 'Ultra Mítico', emoji: '🌌', weight: 0, color: 0x7c3aed },
  celestial: { name: 'Celestial', emoji: '🌟', weight: 0, color: 0xf5e6ff }
};

// raridades de lendários: não procriam, não aparecem em ovos nem na Torre
const LEGEND = ['lendario', 'mitico', 'ultramitico', 'celestial'];
const isLegend = sp => LEGEND.includes(typeof sp === 'string' ? sp : sp?.rarity);

// iniciais de cada região (STARTERS = os da primeira, para quem começa a jornada)
const startersOf = region => ORDER.filter(id => SPECIES[id].starter && SPECIES[id].region === region);
const STARTERS = startersOf('r1');
const findSpecies = q => {
  if (!q) return null;
  const k = String(q).trim().toLowerCase();
  return SPECIES[k] || Object.values(SPECIES).find(s => s.name.toLowerCase() === k || String(s.num) === k.replace('#', '')) || null;
};

module.exports = { SPECIES, ORDER, RARITY, LEGEND, isLegend, STARTERS, startersOf, PREVO, baseForm, findSpecies, HABITAT };
