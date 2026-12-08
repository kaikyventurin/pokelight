'use strict';
const fmt = n => Number(n || 0).toLocaleString('pt-BR');
const money = n => `${fmt(n)} moedas`;
const plural = (n, s, p) => `${fmt(n)} ${n === 1 ? s : p}`;
const ts = (date, style = 'R') => `<t:${Math.floor(new Date(date).getTime() / 1000)}:${style}>`;
function duration(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  if (h) return `${h}h ${m}min`;
  if (m) return `${m}min${sec && m < 5 ? ` ${sec}s` : ''}`;
  return `${sec}s`;
}
const bar = (pct, size = 10) => {
  const p = Math.max(0, Math.min(1, pct));
  const full = Math.round(p * size);
  return '▰'.repeat(full) + '▱'.repeat(size - full);
};
const clampInt = (v, min, max, def) => { const n = parseInt(String(v).replace(/\D/g, ''), 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };
module.exports = { fmt, money, plural, ts, duration, bar, clampInt };
