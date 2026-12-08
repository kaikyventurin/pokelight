'use strict';
// Sistema elemental próprio do Primalis: 16 elementos com tabela de vantagens original.
const TYPES = {
  neutro: { name: 'Neutro', emoji: '⚪', color: 0xa8a29e },
  chama: { name: 'Chama', emoji: '🔥', color: 0xf97316 },
  mare: { name: 'Maré', emoji: '💧', color: 0x3b82f6 },
  flora: { name: 'Flora', emoji: '🌿', color: 0x22c55e },
  raio: { name: 'Raio', emoji: '⚡', color: 0xeab308 },
  gelo: { name: 'Gelo', emoji: '❄️', color: 0x67e8f9 },
  terra: { name: 'Terra', emoji: '🪨', color: 0xa16207 },
  vento: { name: 'Vento', emoji: '🌪️', color: 0x93c5fd },
  toxina: { name: 'Toxina', emoji: '☠️', color: 0xa855f7 },
  mente: { name: 'Mente', emoji: '🔮', color: 0xec4899 },
  sombra: { name: 'Sombra', emoji: '🌑', color: 0x44403c },
  luz: { name: 'Luz', emoji: '✨', color: 0xfde68a },
  metal: { name: 'Metal', emoji: '⚙️', color: 0x94a3b8 },
  bruto: { name: 'Bruto', emoji: '👊', color: 0xb91c1c },
  espectro: { name: 'Espectro', emoji: '👻', color: 0x6d28d9 },
  draco: { name: 'Draco', emoji: '🐉', color: 0x4f46e5 }
};

// atacante -> { defensor: multiplicador } (ausente = 1x)
const CHART = {
  neutro: { terra: 0.5, metal: 0.5, espectro: 0 },
  chama: { flora: 2, gelo: 2, metal: 2, chama: 0.5, mare: 0.5, terra: 0.5, draco: 0.5 },
  mare: { chama: 2, terra: 2, mare: 0.5, flora: 0.5, draco: 0.5 },
  flora: { mare: 2, terra: 2, chama: 0.5, flora: 0.5, toxina: 0.5, vento: 0.5, metal: 0.5, draco: 0.5 },
  raio: { mare: 2, vento: 2, raio: 0.5, flora: 0.5, draco: 0.5, terra: 0 },
  gelo: { flora: 2, terra: 2, vento: 2, draco: 2, chama: 0.5, mare: 0.5, gelo: 0.5, metal: 0.5 },
  terra: { chama: 2, raio: 2, toxina: 2, metal: 2, flora: 0.5, vento: 0 },
  vento: { flora: 2, bruto: 2, raio: 0.5, terra: 0.5, metal: 0.5 },
  toxina: { flora: 2, luz: 2, toxina: 0.5, terra: 0.5, espectro: 0.5, metal: 0 },
  mente: { bruto: 2, toxina: 2, mente: 0.5, metal: 0.5, sombra: 0 },
  sombra: { mente: 2, espectro: 2, bruto: 0.5, sombra: 0.5, luz: 0.5 },
  luz: { sombra: 2, draco: 2, bruto: 2, chama: 0.5, toxina: 0.5, metal: 0.5 },
  metal: { gelo: 2, terra: 2, luz: 2, chama: 0.5, mare: 0.5, raio: 0.5, metal: 0.5 },
  bruto: { neutro: 2, gelo: 2, terra: 2, sombra: 2, metal: 2, vento: 0.5, toxina: 0.5, mente: 0.5, luz: 0.5, espectro: 0 },
  espectro: { espectro: 2, mente: 2, sombra: 0.5, neutro: 0 },
  draco: { draco: 2, metal: 0.5, luz: 0 }
};

// Quem tem todos os elementos (a celestial Seraphyx) recebe dano neutro de tudo: as fraquezas e as
// resistências de cada elemento se anulam.
const allTypes = types => types.length > 2;

function effectiveness(moveType, defenderTypes) {
  if (allTypes(defenderTypes)) return 1;
  return defenderTypes.reduce((m, t) => m * (CHART[moveType]?.[t] ?? 1), 1);
}

const typeLabel = types => (allTypes(types) ? 'Todos os elementos' : types.map(t => `${TYPES[t].emoji} ${TYPES[t].name}`).join(' / '));
const typeNames = (types, sep = ' / ') => (allTypes(types) ? 'Todos os elementos' : types.map(t => TYPES[t].name).join(sep));

module.exports = { TYPES, CHART, effectiveness, typeLabel, typeNames, allTypes };
