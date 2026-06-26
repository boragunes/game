import { overlay, breathe, type Frame } from './engine';
import { categoryLevel } from '@/game/core';

// 28 wide × 24 tall, front-facing. Built from a shared HEAD + per-build TORSO +
// shared LEGS so physique can evolve while keeping alignment.

// rows 0–10
const HEAD: Frame = [
  '                            ',
  '          ........          ',
  '         .hhhhhhhh.          ',
  '        .hhhhhhhhhh.         ',
  '        .hssssssssh.         ',
  '        .ssssssssss.         ',
  '        .sswksskwss.         ',
  '        .ssssssssss.         ',
  '        .ssssRRssss.         ',
  '         .ssssssss.          ',
  '            .ss.             ',
];

// rows 17–23
const LEGS: Frame = [
  '       .nnnnnnnnnnnn.        ',
  '        .nnnnnnnnnn.         ',
  '        .nnnn  nnnn.         ',
  '        .nnn.  .nnn.         ',
  '        .nnn.  .nnn.         ',
  '        .OOO.  .OOO.         ',
  '       .OOOO.  .OOOO.        ',
];

// rows 11–16 per physique tier (0 lean → 3 hulking)
const TORSOS: Frame[] = [
  // 0 — lean
  [
    '        .CccccccccC.        ',
    '        .CccccccccC.        ',
    '        .CccccccccC.        ',
    '        .CccccccccC.        ',
    '        .CccccccccC.        ',
    '        .oooGGGGooo.        ',
  ],
  // 1 — fit
  [
    '       .CccccccccccC.       ',
    '       .CccccccccccC.       ',
    '       .CccccccccccC.       ',
    '      s.CccccccccccC.s      ',
    '       .CccccccccccC.       ',
    '       .oooooGGooooo.       ',
  ],
  // 2 — muscular
  [
    '      .CccccccccccccC.      ',
    '      .CccccccccccccC.      ',
    '     s.CccccccccccccC.s     ',
    '     sSCccccccccccccCSs     ',
    '      .CccccccccccccC.      ',
    '      .ooooooGGoooooo.      ',
  ],
  // 3 — hulking
  [
    '     .RCccccccccccccCR.     ',
    '     .RCccccccccccccCR.     ',
    '    sR.CccccccccccccC.Rs    ',
    '    sSR.CccccccccccccCRSs   ',
    '     .RCccccccccccccCR.     ',
    '     .ooooooGGGGoooooo.     ',
  ],
];

const FIERCE_BROW: Frame = ['          R    R            ']; // overlay at eyes for hulk

// Scholar overlays
const GLASSES: Frame = ['           mm..mm           ']; // oy = 6
const BOOK: Frame = [
  '                     bbbb   ',
  '                    bBBBBb  ',
  '                    bBllBb  ',
  '                    bBBBBb  ',
  '                     bbbb   ',
];

export type Build = 0 | 1 | 2 | 3;
export type Scholar = 0 | 1 | 2 | 3;

export function physiqueTier(sportsLevel: number): Build {
  if (sportsLevel >= 7) return 3;
  if (sportsLevel >= 4) return 2;
  if (sportsLevel >= 2) return 1;
  return 0;
}

export function scholarTier(academicsLevel: number): Scholar {
  if (academicsLevel >= 7) return 3;
  if (academicsLevel >= 4) return 2;
  if (academicsLevel >= 2) return 1;
  return 0;
}

function baseBody(build: Build): Frame {
  return [...HEAD, ...TORSOS[build], ...LEGS];
}

export interface HeroLook {
  build: Build;
  scholar: Scholar;
}

/** Build the animated idle frames for a given look. */
export function heroIdleFrames(look: HeroLook): Frame[] {
  let body = baseBody(look.build);
  if (look.build === 3) body = overlay(body, FIERCE_BROW, 0, 0);
  if (look.scholar >= 1) body = overlay(body, GLASSES, 0, 0);
  if (look.scholar >= 2) {
    // scholar mantle across the shoulders
    body = overlay(body, ['        uUUUUUUUUUUu        '], 0, 11);
  }
  if (look.scholar >= 3) {
    body = overlay(body, BOOK, 0, 11);
    body = overlay(body, ['      l               l     '], 0, 4); // arcane sparks
  }
  return breathe(body);
}

export function lookFromState(sportsLevel: number, academicsLevel: number): HeroLook {
  return { build: physiqueTier(sportsLevel), scholar: scholarTier(academicsLevel) };
}

export { categoryLevel };
