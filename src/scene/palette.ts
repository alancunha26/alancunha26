import { Color } from 'three';

/** Colours stay in display space from palette to screen, so the scene matches the page exactly. */
export const ink = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return new Color((value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
};

/** Tokyo Night Moon, plus the few warmer tones a night city needs. */
export const color = {
  ink: '#12131c',
  night: '#191b29',
  slate: '#2f334d',
  steel: '#444a73',
  stone: '#6a739f',
  mist: '#a9b1d6',
  paper: '#dfe4fb',
  cream: '#f3e4cf',
  grass: '#3e6f78',
  moss: '#4c8a84',
  mint: '#4fd6be',
  leaf: '#7fb98a',
  blue: '#82aaff',
  cyan: '#86e1fc',
  violet: '#c099ff',
  plum: '#7a5f9e',
  pink: '#fca7ea',
  blossom: '#f7a8c9',
  rose: '#d9779f',
  red: '#ff757f',
  orange: '#ff966c',
  yellow: '#ffc777',
  lamp: '#ffe0a3',
  wood: '#9a6a5b',
  bark: '#5e4656',
} as const;

export const walls = ['#8b95c9', '#b9a6dc', '#d9a9bd', '#7f9fd0', '#c9cdea', '#e0c2ae', '#6f7fb5', '#9ec5c9'] as const;
export const roofs = ['#4a5287', '#a8557a', '#3f6f93', '#6a4f93', '#c46a62'] as const;
export const neon = [color.pink, color.cyan, color.yellow, color.mint, color.red, color.violet] as const;
