/**
 * Global App Constants
 * Change APP_NAME here to rebrand the entire application.
 */
export const APP_NAME = 'Colo de Mãe';
export const APP_SHORT_NAME = 'Colo de Mãe';
export const APP_TAGLINE = 'Sua turma de mães, do positivo ao primeiro ano do bebê';

// Página de vendas / checkout (Wiven). Defina VITE_SALES_URL no Cloudflare.
export const SALES_URL = import.meta.env.VITE_SALES_URL || 'https://wiven.com.br';

// Palette reference
export const THEME_COLORS = {
  terracotta: '#C93468',
  terracottaDark: '#A2244F',
  terracottaLight: '#D9578A',
  roseSoft: '#FAD3E1',
  roseLight: '#FFEFF5',
  cream: '#FFF6F9',
  sage: '#13806E',
  sageLight: '#E3F7F2',
  textMain: '#3A2440',
  alertRed: '#C62841',
};

// Nickname generator wordlists (cute, cozy, neutral, poetic)
export const NICKNAME_ADJECTIVES = [
  'Serena',
  'Mansa',
  'Calma',
  'Suave',
  'Luminosa',
  'Acolhedora',
  'Gentil',
  'Doce',
  'Valente',
  'Florinda',
  'Amorosa',
  'Radiante',
  'Tranquila',
  'Afetuosa',
  'Dourada',
];

export const NICKNAME_NOUNS = [
  'Lua',
  'Brisa',
  'Girassol',
  'Estrela',
  'Nuvem',
  'Aurora',
  'Pétala',
  'Semente',
  'Orquídea',
  'Jasmim',
  'Ciranda',
  'Canção',
  'Melodia',
  'Gotinha',
  'RaioDeSol',
  'Lavanda',
  'Maré',
];
