import { PALETTE, type Palette } from './palette';

// A frame is an array of equal-ish-length strings; each char is a palette key.
export type Frame = string[];

export interface Grid {
  w: number;
  h: number;
  rows: string[];
}

/** Pad a frame to a rectangular grid of spaces. */
export function grid(frame: Frame): Grid {
  const w = frame.reduce((m, r) => Math.max(m, r.length), 0);
  const rows = frame.map((r) => (r.length < w ? r + ' '.repeat(w - r.length) : r));
  return { w, h: rows.length, rows };
}

/** Paint `top` over `base` at (ox, oy); non-space pixels of top win. */
export function overlay(base: Frame, top: Frame, ox = 0, oy = 0): Frame {
  const b = grid(base);
  const t = grid(top);
  const out = b.rows.map((r) => r.split(''));
  for (let y = 0; y < t.h; y++) {
    const ty = y + oy;
    if (ty < 0 || ty >= b.h) continue;
    for (let x = 0; x < t.w; x++) {
      const tx = x + ox;
      if (tx < 0 || tx >= b.w) continue;
      const ch = t.rows[y][x];
      if (ch && ch !== ' ') out[ty][tx] = ch;
    }
  }
  return out.map((r) => r.join(''));
}

export function stack(base: Frame, ...layers: { f: Frame; ox?: number; oy?: number }[]): Frame {
  return layers.reduce((acc, l) => overlay(acc, l.f, l.ox ?? 0, l.oy ?? 0), base);
}

/** Shift content vertically within the same height (fill with spaces). */
export function shiftV(frame: Frame, dy: number): Frame {
  const g = grid(frame);
  const empty = ' '.repeat(g.w);
  const out: string[] = [];
  for (let y = 0; y < g.h; y++) {
    const sy = y - dy;
    out.push(sy >= 0 && sy < g.h ? g.rows[sy] : empty);
  }
  return out;
}

export function mirror(frame: Frame): Frame {
  return grid(frame).rows.map((r) => r.split('').reverse().join(''));
}

export function measure(frame: Frame): { w: number; h: number } {
  const g = grid(frame);
  return { w: g.w, h: g.h };
}

/** Draw a frame to a 2D context at integer scale. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  scale: number,
  palette: Palette = PALETTE,
  ox = 0,
  oy = 0,
): void {
  const g = grid(frame);
  for (let y = 0; y < g.h; y++) {
    const row = g.rows[y];
    for (let x = 0; x < g.w; x++) {
      const ch = row[x];
      if (!ch || ch === ' ') continue;
      const color = palette[ch];
      if (!color || color === 'transparent') continue;
      ctx.fillStyle = color;
      ctx.fillRect((ox + x) * scale, (oy + y) * scale, scale, scale);
    }
  }
}

/** Make a gentle 2-frame "breathing" idle from a base frame. */
export function breathe(frame: Frame): Frame[] {
  return [frame, shiftV(frame, 1)];
}
