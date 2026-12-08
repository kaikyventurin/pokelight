'use strict';
// Identidade visual do Primalis: roxo + branco, com amarelo apenas nas imagens.
const THEME = {
  purple: '#8b5cf6',
  purpleDeep: '#6d28d9',
  purpleDark: '#2e1065',
  purpleNight: '#14092b',
  purpleSoft: '#c4b5fd',
  purpleGlow: '#a78bfa',
  white: '#ffffff',
  text: '#f5f3ff',
  muted: '#c4b5fd',
  dim: '#8b7fb0',
  panel: 'rgba(23, 12, 48, 0.86)',
  panelBorder: 'rgba(167, 139, 250, 0.55)',
  hpHigh: '#a78bfa',
  hpMid: '#e9d5ff',
  hpLow: '#f0abfc',
  // amarelo do servidor: usado só nas imagens (detalhes, ornamentos e destaques)
  gold: '#facc15',
  goldSoft: '#fde68a',
  goldDeep: '#ca8a04',
  fontTitle: 'Cinzel',
  fontBody: 'Nunito'
};
// cor de destaque dos containers Components V2
const ACCENT = 0x8b5cf6;
const ACCENT_DARK = 0x6d28d9;
const ACCENT_LIGHT = 0xc4b5fd;

module.exports = { THEME, ACCENT, ACCENT_DARK, ACCENT_LIGHT };
