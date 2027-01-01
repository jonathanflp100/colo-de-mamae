export interface AvatarStyle {
  bg: string;
  text: string;
  initial: string;
}

const PALETTES = [
  { bg: '#FAD3E1', text: '#A2244F' }, // Rose soft
  { bg: '#E3F7F2', text: '#116B5C' }, // Sage light
  { bg: '#FFEFF5', text: '#C93468' }, // Pale Terracotta
  { bg: '#EAE5F3', text: '#4C3B68' }, // Gentle Lavender
  { bg: '#FCEFD8', text: '#785217' }, // Honey Cream
  { bg: '#E2EEF4', text: '#275269' }, // Soft River Blue
  { bg: '#EAD9E3', text: '#543657' }, // Warm Clay
  { bg: '#F7E2E6', text: '#7C3443' }, // Petal Pink
  { bg: '#E5ECE0', text: '#3E5533' }, // Olive Sprig
  { bg: '#C93468', text: '#FFFFFF' }, // Terracotta Dark
  { bg: '#13806E', text: '#FFFFFF' }, // Sage Accent
];

export function getAvatarStyle(nickname: string): AvatarStyle {
  const clean = (nickname || 'M').trim();
  const initial = clean.charAt(0).toUpperCase();

  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }

  const index = Math.abs(hash) % PALETTES.length;
  const palette = PALETTES[index];

  return {
    bg: palette.bg,
    text: palette.text,
    initial,
  };
}
