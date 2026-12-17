'use strict';
// Itens do Primalis. kind: capsula | cura | status | revive | pp | evolucao | comida | especial
// price 0 = não vendido na loja. sell = valor de venda (metade do preço por padrão).
const ITEMS = {};
const CATEGORIES = {
  capsula: { name: 'Cápsulas', emoji: '🔴' },
  cura: { name: 'Cura', emoji: '🧪' },
  comida: { name: 'Comidas', emoji: '🍖' },
  evolucao: { name: 'Cristais de evolução', emoji: '💎' },
  especial: { name: 'Especiais', emoji: '🎁' }
};
function I(id, name, emoji, kind, price, desc, data = {}) {
  ITEMS[id] = { id, name, emoji, kind, price, sell: data.sell ?? Math.floor(price / 2), desc, category: data.category || kind, ...data };
}

// Cápsulas de captura
I('capsula', 'Cápsula', '🔴', 'capsula', 200, 'Cápsula padrão para capturar primais selvagens.', { mult: 1 });
I('super_capsula', 'Super Cápsula', '🔵', 'capsula', 600, 'Taxa de captura 1,5× maior.', { mult: 1.5 });
I('ultra_capsula', 'Ultra Cápsula', '🟡', 'capsula', 1200, 'Taxa de captura 2× maior.', { mult: 2 });
I('capsula_rapida', 'Cápsula Relâmpago', '⚡', 'capsula', 1000, '4× mais eficaz se lançada no primeiro turno.', { mult: 1, firstTurn: 4 });
I('capsula_crepuscular', 'Cápsula Crepuscular', '🌙', 'capsula', 1000, '3× mais eficaz contra primais Sombra e Espectro.', { mult: 1, typeBonus: { types: ['sombra', 'espectro'], mult: 3 } });
I('capsula_marinha', 'Cápsula Marinha', '🌊', 'capsula', 1000, '3× mais eficaz contra primais Maré e Flora.', { mult: 1, typeBonus: { types: ['mare', 'flora'], mult: 3 } });
I('capsula_tropical', 'Cápsula Tropical', '🌴', 'capsula', 1000, '3× mais eficaz contra primais Vento, Toxina e Terra.', { mult: 1, typeBonus: { types: ['vento', 'toxina', 'terra'], mult: 3 } });
I('capsula_mestra', 'Cápsula Mestra', '🟣', 'capsula', 0, 'Captura garantida. Extremamente rara.', { mult: 255, sell: 0, category: 'capsula' });

// Cura de PV
I('pocao', 'Poção', '🧪', 'cura', 300, 'Restaura 20 PV.', { heal: 20, category: 'cura' });
I('super_pocao', 'Super Poção', '🧴', 'cura', 700, 'Restaura 60 PV.', { heal: 60, category: 'cura' });
I('hiper_pocao', 'Hiper Poção', '💉', 'cura', 1200, 'Restaura 120 PV.', { heal: 120, category: 'cura' });
I('pocao_maxima', 'Poção Máxima', '🏺', 'cura', 2500, 'Restaura todos os PV.', { heal: 9999, category: 'cura' });
I('reviver', 'Pena Revigorante', '🪶', 'revive', 1500, 'Reanima um primal desmaiado com metade dos PV.', { revive: 0.5, category: 'cura' });
I('reviver_max', 'Pena Dourada', '🌟', 'revive', 0, 'Reanima com todos os PV.', { revive: 1, sell: 2000, category: 'cura' });
I('antidoto', 'Antídoto', '💊', 'status', 150, 'Cura envenenamento.', { cures: ['poison'], category: 'cura' });
I('pomada', 'Pomada Fria', '🩹', 'status', 200, 'Cura queimaduras.', { cures: ['burn'], category: 'cura' });
I('relaxante', 'Relaxante Muscular', '🫙', 'status', 200, 'Cura paralisia.', { cures: ['paralysis'], category: 'cura' });
I('sino', 'Sino Despertador', '🔔', 'status', 200, 'Acorda um primal adormecido.', { cures: ['sleep'], category: 'cura' });
I('aquecedor', 'Pedra Aquecida', '🫚', 'status', 200, 'Descongela um primal.', { cures: ['freeze'], category: 'cura' });
I('cura_total', 'Cura Total', '💖', 'status', 600, 'Cura qualquer problema de estado.', { cures: ['poison', 'burn', 'paralysis', 'sleep', 'freeze'], category: 'cura' });
I('elixir', 'Elixir', '🍶', 'pp', 1800, 'Restaura 10 PP de todos os golpes.', { pp: 10, category: 'cura' });
I('remedio', 'Remédio Herbal', '🌿', 'cuidado', 400, 'Cura doenças e devolve a saúde de um primal doente.', { health: 100, category: 'cura' });

// Comidas (sistema de cuidados)
I('baga_doce', 'Baga Doce', '🫐', 'comida', 80, 'Um petisco leve. +15 fome, +2 felicidade.', { food: 15, happy: 2, category: 'comida' });
I('pao_mel', 'Pão de Mel', '🍞', 'comida', 180, 'Macio e nutritivo. +30 fome, +4 felicidade.', { food: 30, happy: 4, category: 'comida' });
I('peixe_assado', 'Peixe Assado', '🐟', 'comida', 300, 'Proteína de qualidade. +45 fome, +5 felicidade, +5 energia.', { food: 45, happy: 5, energy: 5, category: 'comida' });
I('ensopado', 'Ensopado Primal', '🍲', 'comida', 550, 'Receita tradicional. +65 fome, +8 felicidade, +10 energia.', { food: 65, happy: 8, energy: 10, category: 'comida' });
I('banquete', 'Banquete Real', '🍱', 'comida', 1200, 'Um festim digno de campeões. Enche a fome, +15 felicidade, +25 energia.', { food: 100, happy: 15, energy: 25, category: 'comida' });
I('doce_estelar', 'Doce Estelar', '🍬', 'comida', 900, 'Guloseima rara. +10 fome, +25 felicidade.', { food: 10, happy: 25, category: 'comida' });
I('cafe_forte', 'Café Energético', '☕', 'comida', 450, 'Devolve +40 de energia.', { food: 5, energy: 40, category: 'comida' });

// Evolução
I('cristal_igneo', 'Cristal Ígneo', '🔶', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_marinho', 'Cristal Marinho', '🔷', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_trovao', 'Cristal Trovão', '💛', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_solar', 'Cristal Solar', '🌞', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_lunar', 'Cristal Lunar', '🌙', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_glacial', 'Cristal Glacial', '🧊', 'evolucao', 3000, 'Faz certas espécies evoluírem.', { category: 'evolucao' });
I('cristal_prismatico', 'Cristal Prismático', '🌈', 'evolucao', 3500, 'Faz certas espécies do Arquipélago de Solmar evoluírem.', { category: 'evolucao' });

// Especiais
I('fruto_ancestral', 'Fruto Ancestral', '🍑', 'especial', 4800, 'Sobe 1 nível do primal instantaneamente.', { levelUp: 1, category: 'especial' });
I('essencia_genetica', 'Essência Genética', '🧬', 'especial', 0, 'Rerrola os genes de um primal (mantém o melhor de cada atributo).', { sell: 3000, category: 'especial' });
I('pergaminho_temperamento', 'Pergaminho do Temperamento', '📜', 'especial', 6000, 'Troca o temperamento de um primal por outro aleatório.', { category: 'especial' });
I('amuleto_sorte', 'Amuleto da Sorte', '🍀', 'especial', 0, 'Item raro de expedição. Dá +50% de moedas na próxima expedição.', { sell: 1500, category: 'especial' });
I('ovo_misterioso', 'Ovo Misterioso', '🥚', 'especial', 0, 'Choque para descobrir qual primal está dentro!', { sell: 0, category: 'especial' });

const STATUS = {
  burn: { name: 'Queimado', short: 'QMD', emoji: '🔥' },
  poison: { name: 'Envenenado', short: 'ENV', emoji: '☠️' },
  paralysis: { name: 'Paralisado', short: 'PAR', emoji: '⚡' },
  sleep: { name: 'Adormecido', short: 'DOR', emoji: '💤' },
  freeze: { name: 'Congelado', short: 'CGL', emoji: '🧊' }
};

module.exports = { ITEMS, CATEGORIES, STATUS };
