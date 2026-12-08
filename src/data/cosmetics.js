'use strict';
// Opções de personalização do treinador (desenhadas pelo próprio bot na carta do treinador).
const SKINS = [
  { id: 'clara', name: 'Clara', color: '#f6d5b8' },
  { id: 'media', name: 'Média', color: '#e0ac7e' },
  { id: 'morena', name: 'Morena', color: '#b97a4f' },
  { id: 'escura', name: 'Escura', color: '#7a4a2c' },
  { id: 'retinta', name: 'Retinta', color: '#4e2f1c' }
];
const HAIR_STYLES = [
  { id: 'curto', name: 'Curto' },
  { id: 'espetado', name: 'Espetado' },
  { id: 'longo', name: 'Longo' },
  { id: 'rabo', name: 'Rabo de cavalo' },
  { id: 'cacheado', name: 'Cacheado' },
  { id: 'chanel', name: 'Chanel' },
  { id: 'coque', name: 'Coque' },
  { id: 'careca', name: 'Raspado' }
];
const HAIR_COLORS = [
  { id: 'preto', name: 'Preto', color: '#1f1b1a' },
  { id: 'castanho', name: 'Castanho', color: '#5b3a24' },
  { id: 'loiro', name: 'Loiro', color: '#e8c36a' },
  { id: 'ruivo', name: 'Ruivo', color: '#c2502b' },
  { id: 'branco', name: 'Branco', color: '#e5e7eb' },
  { id: 'azul', name: 'Azul', color: '#3b82f6' },
  { id: 'rosa', name: 'Rosa', color: '#f472b6' },
  { id: 'verde', name: 'Verde', color: '#22c55e' },
  { id: 'roxo', name: 'Roxo', color: '#8b5cf6' }
];
const EYE_COLORS = [
  { id: 'castanho', name: 'Castanhos', color: '#7a4a2a' },
  { id: 'preto', name: 'Pretos', color: '#2d2433' },
  { id: 'mel', name: 'Mel', color: '#c08a2e' },
  { id: 'verde', name: 'Verdes', color: '#2f9b55' },
  { id: 'azul', name: 'Azuis', color: '#2f78d6' },
  { id: 'cinza', name: 'Cinzentos', color: '#7d8796' },
  { id: 'roxo', name: 'Roxos', color: '#8b5cf6' },
  { id: 'vermelho', name: 'Vermelhos', color: '#d43c4c' }
];
const OUTFITS = [
  { id: 'aventureiro', name: 'Aventureiro', color: '#2563eb', accent: '#f8fafc' },
  { id: 'brasa', name: 'Brasa', color: '#dc2626', accent: '#fde047' },
  { id: 'floresta', name: 'Ametista', color: '#15803d', accent: '#bbf7d0' },
  { id: 'noturno', name: 'Noturno', color: '#1e1b4b', accent: '#a78bfa' },
  { id: 'real', name: 'Real', color: '#7c3aed', accent: '#fcd34d' },
  { id: 'neve', name: 'Neve', color: '#e2e8f0', accent: '#38bdf8' },
  { id: 'sombra', name: 'Sombra', color: '#18181b', accent: '#ef4444' },
  { id: 'coral', name: 'Coral', color: '#fb7185', accent: '#fff7ed' }
];
const ACCESSORIES = [
  { id: 'nenhum', name: 'Nenhum' },
  { id: 'bone', name: 'Boné' },
  { id: 'gorro', name: 'Gorro' },
  { id: 'oculos', name: 'Óculos' },
  { id: 'coroa', name: 'Coroa', req: { badges: 8 }, reqText: '8 insígnias' },
  { id: 'faixa', name: 'Faixa de herói' },
  { id: 'chapeu', name: 'Chapéu de explorador' }
];
const THEMES = [
  { id: 'meia_noite', name: 'Meia-noite', colors: ['#0f0a1e', '#2e1065'], accent: '#c4b5fd' },
  { id: 'aurora', name: 'Aurora', colors: ['#1e1b4b', '#4c1d95'], accent: '#e9d5ff' },
  { id: 'vulcanico', name: 'Orquídea', colors: ['#1c0a1f', '#581c87'], accent: '#f5d0fe' },
  { id: 'floresta', name: 'Floresta', colors: ['#0f0a24', '#3b0764'], accent: '#d8b4fe' },
  { id: 'real', name: 'Real', colors: ['#2e1065', '#581c87'], accent: '#fcd34d' },
  { id: 'oceano', name: 'Índigo', colors: ['#0c0a2e', '#312e81'], accent: '#c7d2fe' },
  { id: 'lendario', name: 'Lendário', colors: ['#14092b', '#6b21a8'], accent: '#ffffff', req: { league: 1 }, reqText: 'Vencer a Liga' }
];
const TITLES = [
  { id: 'novato', name: 'Treinador Novato' },
  { id: 'explorador', name: 'Explorador', req: { explorations: 25 }, reqText: '25 explorações' },
  { id: 'colecionador', name: 'Colecionador', req: { caught: 30 }, reqText: '30 espécies capturadas' },
  { id: 'mestre_codex', name: 'Mestre do Códex', req: { caught: 68 }, reqText: 'Códex completo (sem míticos)' },
  { id: 'desafiante', name: 'Desafiante', req: { badges: 4 }, reqText: '4 insígnias' },
  { id: 'veterano', name: 'Veterano das Arenas', req: { badges: 8 }, reqText: '8 insígnias' },
  { id: 'campeao', name: 'Campeão de Primalis', req: { league: 1 }, reqText: 'Vencer a Liga' },
  { id: 'cuidador', name: 'Cuidador Dedicado', req: { cares: 100 }, reqText: '100 cuidados' },
  { id: 'duelista', name: 'Duelista', req: { pvpWins: 10 }, reqText: '10 vitórias PvP' },
  { id: 'cacador_brilho', name: 'Caçador de Brilhos', req: { shinies: 1 }, reqText: 'Capturar um primal brilhante' }
];

function meetsReq(req, t) {
  if (!req) return true;
  const s = t.stats || {};
  if (req.badges && (t.badges?.length || 0) < req.badges) return false;
  if (req.league && (t.leagueWins || 0) < req.league) return false;
  if (req.caught && (t.codex?.caught?.length || 0) < req.caught) return false;
  for (const k of ['explorations', 'cares', 'pvpWins', 'shinies']) if (req[k] && (s[k] || 0) < req[k]) return false;
  return true;
}

module.exports = { SKINS, HAIR_STYLES, HAIR_COLORS, EYE_COLORS, OUTFITS, ACCESSORIES, THEMES, TITLES, meetsReq };
