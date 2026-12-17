'use strict';
// Golpes originais do Primalis.
// cat: F = físico, E = especial, S = status | acc null = nunca erra | tier define o nível em que é aprendido.
// opts: pri (prioridade), status [efeito, chance%], stage { who, stats, chance }, drain, recoil, heal,
//       hits [min,max], flinch (0-1), crit (taxa alta), confuse (chance%)
const MOVES = {};
function M(id, name, type, cat, power, acc, pp, tier, opts = {}) {
  MOVES[id] = { id, name, type, cat, power, acc, pp, tier, desc: opts.desc || '', ...opts };
}

// ⚪ Neutro
M('trombada', 'Trombada', 'neutro', 'F', 40, 100, 35, 1);
M('rosnado', 'Rosnado', 'neutro', 'S', 0, 100, 40, 1, { stage: { who: 'foe', stats: { atk: -1 } } });
M('olhar_firme', 'Olhar Firme', 'neutro', 'S', 0, 100, 30, 1, { stage: { who: 'foe', stats: { def: -1 } } });
M('golpe_veloz', 'Golpe Veloz', 'neutro', 'F', 40, 100, 30, 1, { pri: 1 });
M('multitapa', 'Multitapa', 'neutro', 'F', 18, 85, 20, 2, { hits: [2, 5] });
M('pancada', 'Pancada', 'neutro', 'F', 70, 100, 20, 2);
M('cantiga', 'Cantiga de Ninar', 'neutro', 'S', 0, 55, 15, 2, { status: ['sleep', 100] });
M('regenerar', 'Regenerar', 'neutro', 'S', 0, null, 10, 3, { heal: 0.5 });
M('grito_agudo', 'Grito Agudo', 'neutro', 'E', 90, 100, 10, 3);
M('foco_total', 'Foco Total', 'neutro', 'S', 0, null, 20, 3, { stage: { who: 'self', stats: { atk: 2 } } });
M('impacto_brutal', 'Impacto Brutal', 'neutro', 'F', 120, 100, 15, 4, { recoil: 0.33 });

// 🔥 Chama
M('centelha', 'Centelha', 'chama', 'E', 40, 100, 25, 1, { status: ['burn', 10] });
M('fogo_fatuo', 'Fogo-Fátuo', 'chama', 'S', 0, 85, 15, 2, { status: ['burn', 100] });
M('garra_ignea', 'Garra Ígnea', 'chama', 'F', 65, 95, 15, 2, { status: ['burn', 10] });
M('jato_chamas', 'Jato de Chamas', 'chama', 'E', 90, 100, 15, 3, { status: ['burn', 10] });
M('investida_flamejante', 'Investida Flamejante', 'chama', 'F', 120, 100, 15, 4, { recoil: 0.33, status: ['burn', 10] });
M('inferno_solar', 'Inferno Solar', 'chama', 'E', 120, 85, 5, 4, { status: ['burn', 20] });

// 💧 Maré
M('borrifo', 'Borrifo', 'mare', 'E', 40, 100, 25, 1);
M('bolhas', 'Bolhas', 'mare', 'E', 50, 100, 30, 1, { stage: { who: 'foe', stats: { spe: -1 }, chance: 10 } });
M('nevoa_salgada', 'Névoa Salgada', 'mare', 'S', 0, 100, 20, 2, { stage: { who: 'foe', stats: { acc: -1 } } });
M('lamina_agua', 'Lâmina d\'Água', 'mare', 'F', 70, 100, 15, 2, { crit: true });
M('torrente', 'Torrente', 'mare', 'E', 90, 100, 15, 3);
M('maremoto', 'Maremoto', 'mare', 'E', 115, 80, 5, 4);

// 🌿 Flora
M('folha_cortante', 'Folha Cortante', 'flora', 'F', 45, 95, 25, 1, { crit: true });
M('raiz_sugadora', 'Raiz Sugadora', 'flora', 'E', 40, 100, 15, 1, { drain: 0.5 });
M('chicote_cipo', 'Chicote de Cipó', 'flora', 'F', 65, 100, 20, 2);
M('po_sonifero', 'Pó Sonífero', 'flora', 'S', 0, 75, 15, 2, { status: ['sleep', 100] });
M('raio_clorofila', 'Raio Clorofila', 'flora', 'E', 90, 100, 10, 3);
M('tempestade_petalas', 'Tempestade de Pétalas', 'flora', 'E', 120, 100, 10, 4, { stage: { who: 'self', stats: { spa: -1 } } });

// ⚡ Raio
M('choquinho', 'Choquinho', 'raio', 'E', 40, 100, 30, 1, { status: ['paralysis', 10] });
M('onda_estatica', 'Onda Estática', 'raio', 'S', 0, 90, 20, 1, { status: ['paralysis', 100] });
M('punho_eletrico', 'Punho Elétrico', 'raio', 'F', 75, 100, 15, 2, { status: ['paralysis', 10] });
M('descarga', 'Descarga', 'raio', 'E', 90, 100, 15, 3, { status: ['paralysis', 10] });
M('arranque_volt', 'Arranque Volt', 'raio', 'F', 120, 100, 15, 4, { recoil: 0.33 });
M('colapso_trovao', 'Colapso Trovão', 'raio', 'E', 110, 70, 10, 4, { status: ['paralysis', 30] });

// ❄️ Gelo
M('sopro_frio', 'Sopro Frio', 'gelo', 'E', 40, 100, 25, 1, { stage: { who: 'foe', stats: { spe: -1 }, chance: 100 } });
M('caco_gelo', 'Caco de Gelo', 'gelo', 'F', 40, 100, 30, 2, { pri: 1 });
M('presa_gelada', 'Presa Gelada', 'gelo', 'F', 65, 95, 15, 2, { status: ['freeze', 10], flinch: 0.1 });
M('raio_gelido', 'Raio Gélido', 'gelo', 'E', 90, 100, 10, 3, { status: ['freeze', 10] });
M('nevasca', 'Nevasca', 'gelo', 'E', 110, 70, 5, 4, { status: ['freeze', 10] });

// 🪨 Terra
M('jato_lama', 'Jato de Lama', 'terra', 'E', 20, 100, 10, 1, { stage: { who: 'foe', stats: { acc: -1 }, chance: 100 } });
M('pedrada', 'Pedrada', 'terra', 'F', 50, 90, 15, 1);
M('muralha', 'Muralha Rochosa', 'terra', 'S', 0, null, 15, 2, { stage: { who: 'self', stats: { def: 2 } } });
M('tumulo_rochas', 'Túmulo de Rochas', 'terra', 'F', 60, 95, 15, 2, { stage: { who: 'foe', stats: { spe: -1 }, chance: 100 } });
M('avalanche', 'Avalanche de Pedras', 'terra', 'F', 75, 90, 10, 3, { flinch: 0.3 });
M('tremor', 'Tremor', 'terra', 'F', 100, 100, 10, 3);
M('deslizamento', 'Deslizamento', 'terra', 'F', 100, 80, 5, 4, { flinch: 0.3 });

// 🌪️ Vento
M('lufada', 'Lufada', 'vento', 'E', 40, 100, 35, 1);
M('bicada', 'Bicada', 'vento', 'F', 35, 100, 35, 1);
M('vento_cauda', 'Vento de Cauda', 'vento', 'S', 0, null, 15, 2, { stage: { who: 'self', stats: { spe: 2 } } });
M('asa_cortante', 'Asa Cortante', 'vento', 'F', 60, 100, 35, 2);
M('corrente_ar', 'Corrente de Ar', 'vento', 'E', 75, 95, 15, 3, { flinch: 0.3 });
M('furacao', 'Furacão', 'vento', 'E', 110, 70, 10, 4, { confuse: 30 });

// ☠️ Toxina
M('picada_toxica', 'Picada Tóxica', 'toxina', 'F', 15, 100, 35, 1, { status: ['poison', 30] });
M('gas_toxico', 'Gás Tóxico', 'toxina', 'S', 0, 90, 20, 1, { status: ['poison', 100] });
M('lodo_acido', 'Lodo Ácido', 'toxina', 'E', 65, 100, 20, 2, { status: ['poison', 30] });
M('bomba_lodo', 'Bomba de Lodo', 'toxina', 'E', 90, 100, 10, 3, { status: ['poison', 30] });
M('jato_virulento', 'Jato Virulento', 'toxina', 'F', 120, 80, 5, 4, { status: ['poison', 30] });

// 🔮 Mente
M('pensamento_confuso', 'Pensamento Confuso', 'mente', 'E', 50, 100, 25, 1, { confuse: 10 });
M('hipnose', 'Hipnose', 'mente', 'S', 0, 60, 20, 2, { status: ['sleep', 100] });
M('calma_interior', 'Calma Interior', 'mente', 'S', 0, null, 20, 2, { stage: { who: 'self', stats: { spa: 1, spd: 1 } } });
M('psicoraio', 'Psicoraio', 'mente', 'E', 65, 100, 20, 2, { confuse: 10 });
M('psiquismo', 'Psiquismo', 'mente', 'E', 90, 100, 10, 3, { stage: { who: 'foe', stats: { spd: -1 }, chance: 10 } });
M('impacto_psiquico', 'Impacto Psíquico', 'mente', 'E', 120, 90, 5, 4);

// 🌑 Sombra
M('mordida', 'Mordida', 'sombra', 'F', 60, 100, 25, 1, { flinch: 0.3 });
M('garra_noturna', 'Garra Noturna', 'sombra', 'F', 70, 100, 15, 2, { crit: true });
M('conspirar', 'Conspirar', 'sombra', 'S', 0, null, 20, 3, { stage: { who: 'self', stats: { spa: 2 } } });
M('ataque_furtivo', 'Ataque Furtivo', 'sombra', 'F', 70, 100, 5, 3, { pri: 1 });
M('pulso_sombrio', 'Pulso Sombrio', 'sombra', 'E', 80, 100, 15, 3, { flinch: 0.2 });
M('eclipse', 'Eclipse', 'sombra', 'E', 110, 90, 10, 4);

// ✨ Luz
M('clarao', 'Clarão', 'luz', 'E', 40, 100, 30, 1, { stage: { who: 'foe', stats: { acc: -1 }, chance: 20 } });
M('feixe_prismatico', 'Feixe Prismático', 'luz', 'E', 65, 100, 20, 2);
M('bencao', 'Bênção', 'luz', 'S', 0, null, 10, 2, { heal: 0.5 });
M('aura_brilhante', 'Aura Brilhante', 'luz', 'S', 0, null, 20, 2, { stage: { who: 'self', stats: { spd: 2 } } });
M('lanca_luz', 'Lança de Luz', 'luz', 'F', 80, 100, 15, 3);
M('supernova', 'Supernova', 'luz', 'E', 110, 90, 5, 4);

// ⚙️ Metal
M('garra_metalica', 'Garra Metálica', 'metal', 'F', 50, 95, 35, 1, { stage: { who: 'self', stats: { atk: 1 }, chance: 10 } });
M('estilhacos', 'Estilhaços', 'metal', 'E', 60, 100, 20, 2);
M('couraca', 'Couraça de Ferro', 'metal', 'S', 0, null, 15, 2, { stage: { who: 'self', stats: { def: 2 } } });
M('cabecada_aco', 'Cabeçada de Aço', 'metal', 'F', 80, 100, 15, 3, { flinch: 0.3 });
M('canhao_metal', 'Canhão Metálico', 'metal', 'E', 80, 100, 10, 3, { stage: { who: 'foe', stats: { spd: -1 }, chance: 10 } });
M('meteoro_aco', 'Meteoro de Aço', 'metal', 'F', 100, 85, 10, 4, { stage: { who: 'self', stats: { atk: 1 }, chance: 20 } });

// 👊 Bruto
M('jab', 'Jab', 'bruto', 'F', 40, 100, 30, 1, { pri: 1 });
M('rasteira', 'Rasteira', 'bruto', 'F', 60, 100, 20, 1, { stage: { who: 'foe', stats: { spe: -1 }, chance: 100 } });
M('concentrar_musculos', 'Concentrar Músculos', 'bruto', 'S', 0, null, 20, 2, { stage: { who: 'self', stats: { atk: 1, def: 1 } } });
M('combo_punhos', 'Combo de Punhos', 'bruto', 'F', 25, 90, 15, 2, { hits: [2, 5] });
M('palma_forca', 'Palma de Força', 'bruto', 'F', 75, 100, 10, 2, { status: ['paralysis', 30] });
M('onda_aura', 'Onda de Aura', 'bruto', 'E', 80, null, 20, 3);
M('golpe_devastador', 'Golpe Devastador', 'bruto', 'F', 120, 100, 5, 4, { stage: { who: 'self', stats: { def: -1, spd: -1 } } });

// 👻 Espectro
M('lambida_fantasma', 'Lambida Fantasma', 'espectro', 'F', 30, 100, 30, 1, { status: ['paralysis', 30] });
M('sussurro', 'Sussurro Etéreo', 'espectro', 'S', 0, 90, 15, 1, { confuse: 100 });
M('garra_eterea', 'Garra Etérea', 'espectro', 'F', 70, 100, 15, 2, { crit: true });
M('dissipar', 'Dissipar', 'espectro', 'S', 0, null, 15, 2, { stage: { who: 'self', stats: { eva: 1 } } });
M('esfera_espectral', 'Esfera Espectral', 'espectro', 'E', 80, 100, 15, 3, { stage: { who: 'foe', stats: { spd: -1 }, chance: 20 } });
M('lamento_final', 'Lamento Final', 'espectro', 'E', 100, 100, 10, 4);

// 🐉 Draco
M('escama_cortante', 'Escama Cortante', 'draco', 'F', 40, 100, 30, 1);
M('folego_draconico', 'Fôlego Dracônico', 'draco', 'E', 60, 100, 20, 2, { status: ['paralysis', 30] });
M('garra_draco', 'Garra Dracônica', 'draco', 'F', 80, 100, 15, 3);
M('pulso_draco', 'Pulso Dracônico', 'draco', 'E', 85, 100, 10, 3);
M('danca_draco', 'Dança Dracônica', 'draco', 'S', 0, null, 20, 3, { stage: { who: 'self', stats: { atk: 1, spe: 1 } } });
M('ira_ancestral', 'Ira Ancestral', 'draco', 'F', 120, 100, 10, 4, { recoil: 0.25 });
M('cometa_draco', 'Cometa Dracônico', 'draco', 'E', 130, 90, 5, 4, { stage: { who: 'self', stats: { spa: -2 } } });

// Golpes exclusivos (lendários / assinatura)
M('ignicao_primordial', 'Ignição Primordial', 'chama', 'E', 100, 100, 5, 5, { status: ['burn', 50], signature: true });
M('abismo_total', 'Abismo Total', 'mare', 'E', 100, 100, 5, 5, { flinch: 0.2, signature: true });
M('trovao_celeste', 'Trovão Celeste', 'raio', 'E', 100, 100, 5, 5, { status: ['paralysis', 30], signature: true });
M('fenda_tectonica', 'Fenda Tectônica', 'terra', 'F', 110, 95, 5, 5, { signature: true });
M('aurora_eterna', 'Aurora Eterna', 'luz', 'E', 100, 100, 5, 5, { heal: 0.25, signature: true });
M('mente_absoluta', 'Mente Absoluta', 'mente', 'S', 0, null, 10, 5, { stage: { who: 'self', stats: { spa: 1, spd: 1, spe: 1 } }, signature: true });
M('fogo_serpente', 'Fogo da Serpente', 'chama', 'E', 100, 100, 5, 5, { status: ['burn', 30], confuse: 20, signature: true, desc: 'Chamas fantasmas que queimam e confundem.' });
M('rastro_invertido', 'Rastro Invertido', 'flora', 'F', 100, 100, 5, 5, { stage: { who: 'foe', stats: { acc: -1 }, chance: 50 }, signature: true, desc: 'Investida que deixa rastros falsos e confunde a mira do alvo.' });
M('mare_perolada', 'Maré Perolada', 'mare', 'E', 95, 100, 5, 5, { heal: 0.3, signature: true, desc: 'Onda de luz perolada que também cura quem a usa.' });

const STRUGGLE = { id: 'esforco', name: 'Esforço Final', type: 'neutro', cat: 'F', power: 50, acc: null, pp: 1, tier: 0, recoil: 0.25 };

module.exports = { MOVES, STRUGGLE };
