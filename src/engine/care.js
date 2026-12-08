'use strict';
// Sistema de cuidados: fome, energia, felicidade e saúde evoluem com o tempo real.
const HOUR = 3600_000;
const clamp = v => Math.max(0, Math.min(100, Math.round(v)));

const DEFAULT_CARE = () => ({ hunger: 80, energy: 100, happiness: 70, health: 100, updatedAt: new Date(), sleepingUntil: null, lastPet: null, lastTrain: null, lastExpedition: null, lastBath: null });

// Atualiza os valores de cuidado de acordo com o tempo decorrido (cálculo preguiçoso)
function tick(care, now = Date.now()) {
  const c = { ...DEFAULT_CARE(), ...(care || {}) };
  const last = new Date(c.updatedAt || now).getTime();
  const hours = Math.max(0, (now - last) / HOUR);
  if (hours <= 0) return c;
  const sleeping = c.sleepingUntil && new Date(c.sleepingUntil).getTime() > last;
  const sleepHours = sleeping ? Math.min(hours, (new Date(c.sleepingUntil).getTime() - last) / HOUR) : 0;
  c.hunger = clamp(c.hunger - hours * 4);
  c.energy = clamp(c.energy + (hours - sleepHours) * 6 + sleepHours * 45);
  c.happiness = clamp(c.happiness - hours * (c.hunger < 20 ? 5 : 1.5));
  c.health = clamp(c.health + (c.hunger < 10 ? -hours * 4 : hours * 2));
  if (c.sleepingUntil && new Date(c.sleepingUntil).getTime() <= now) c.sleepingUntil = null;
  c.updatedAt = new Date(now);
  return c;
}

const isSleeping = (care, now = Date.now()) => !!care?.sleepingUntil && new Date(care.sleepingUntil).getTime() > now;

function mood(care) {
  const h = care.happiness;
  if (care.health < 40) return { id: 'doente', label: 'Doente' };
  if (care.hunger < 15) return { id: 'faminto', label: 'Faminto' };
  if (care.energy < 15) return { id: 'exausto', label: 'Exausto' };
  if (h >= 85) return { id: 'radiante', label: 'Radiante' };
  if (h >= 60) return { id: 'feliz', label: 'Feliz' };
  if (h >= 35) return { id: 'entediado', label: 'Entediado' };
  return { id: 'triste', label: 'Triste' };
}

const healthLabel = care => (care.health >= 80 ? 'Saudável' : care.health >= 40 ? 'Indisposto' : 'Doente');

// Verifica se o primal pode realizar uma atividade cansativa
function canAct(care, { energy = 0, hunger = 0 } = {}, now = Date.now()) {
  if (isSleeping(care, now)) return 'está dormindo';
  if (care.health < 40) return 'está doente — use um Remédio Herbal';
  if (care.energy < energy) return `está cansado (energia ${care.energy}%, precisa de ${energy}%)`;
  if (care.hunger < hunger) return `está com fome (fome ${care.hunger}%, precisa de ${hunger}%)`;
  return null;
}

// Duração do sono até a energia ficar cheia (mínimo 10 min, máximo 2 h)
const sleepDuration = care => Math.min(2 * HOUR, Math.max(10 * 60_000, ((100 - care.energy) / 45) * HOUR));

module.exports = { HOUR, clamp, DEFAULT_CARE, tick, isSleeping, mood, healthLabel, canAct, sleepDuration };
