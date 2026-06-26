// Indexed palette for the pixel-art engine. Each single char in sprite data
// maps to a color. ' ' (space) is transparent.
export const PALETTE: Record<string, string> = {
  ' ': 'transparent',
  '.': '#15101a', // outline / darkest

  // skin
  s: '#e8b07a',
  S: '#c98a5a',
  p: '#f6d2a6', // skin highlight

  // hair (brown)
  h: '#6b4a2b',
  H: '#45301a',

  // eyes / sclera
  w: '#f7ecc9',
  k: '#241c14',

  // shirt / tunic (TINTABLE via 'c'/'C' override)
  c: '#3a6ea5',
  C: '#27507c',

  // pants
  n: '#3b2f22',
  N: '#281f15',

  // gold / brass
  g: '#f2c14e',
  G: '#bf8f2c',

  // steel / metal
  m: '#c2ccd6',
  M: '#7d8895',

  // red (aggression / blood / cloth)
  r: '#c0392b',
  R: '#7e241c',

  // scholar robe (purple)
  u: '#8a63cf',
  U: '#5d3f97',

  // book / parchment
  b: '#ecd9a8',
  B: '#bfa066',

  // magic glow / arcane
  l: '#a9e0ff',
  L: '#5aa9e6',

  // greens (creatures / nature)
  e: '#5cc46a',
  E: '#2f8a43',

  // leather / wood / orange
  o: '#d98e2b',
  O: '#9c5f1c',

  // white / shine
  W: '#ffffff',

  // shadow purples (creatures / bg)
  x: '#3a2a40',
  X: '#241830',

  // bone / pale
  z: '#e9e3d0',
  Z: '#b3a98c',
};

export type Palette = Record<string, string>;

/** Returns a palette with the tunic colors ('c','C') replaced by a tint. */
export function tintedPalette(tint?: string): Palette {
  if (!tint) return PALETTE;
  const shade = shadeHex(tint, -0.28);
  return { ...PALETTE, c: tint, C: shade };
}

function shadeHex(hex: string, amt: number): string {
  const m = hex.replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  r = f(r);
  g = f(g);
  b = f(b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
