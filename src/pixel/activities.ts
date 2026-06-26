import { breathe, type Frame } from './engine';
import type { CategoryKey } from '@/types';

// Activity scenes (~32 wide). Tunic uses 'c' (tintable). Each returns animated frames.

const STUDY: Frame = [
  '                                ',
  '           ....                 ',
  '          .hhhh.                ',
  '          hssssh                ',
  '          .sw ws                ',
  '          .ssss.                ',
  '          .cccc.                ',
  '        ..cccccc..              ',
  '       .cccccccccc.   .         ',
  '       s.cccccccc.sccc          ',
  '       .nnnnnnnn.   o           ',
  '    .OOOOOOOOOOOOOOOOOO.        ',
  '    .O  bbbbbb        O.        ',
  '    .O  bBBBBb        O.        ',
  '    .O  bbbbbb        O.        ',
  '    .OO              OO.        ',
  '     O                O         ',
  '                                ',
];

const BENCH_UP: Frame = [
  '                                ',
  '       MMMMMMMMMMMMMM            ',
  '       M            M            ',
  '       M            M            ',
  '          s      s              ',
  '          c      c              ',
  '   .hsscccccccccccccnn.          ',
  '   .hsscccccccccccccnn.          ',
  '   ..OOOOOOOOOOOOOOOOOO..        ',
  '      O O          O O           ',
  '      O O          O O           ',
  '                                ',
];

const BENCH_DOWN: Frame = [
  '                                ',
  '                                ',
  '                                ',
  '       MMMMMMMMMMMMMM            ',
  '       M            M            ',
  '          s      s              ',
  '   .hssccCcccccccCccnn.          ',
  '   .hssccCcccccccCccnn.          ',
  '   ..OOOOOOOOOOOOOOOOOO..        ',
  '      O O          O O           ',
  '      O O          O O           ',
  '                                ',
];

export const STUDY_FRAMES = breathe(STUDY);
export const BENCH_FRAMES = [BENCH_UP, BENCH_DOWN];

/** Activity scene frames for a category, or null to fall back to the idle hero. */
export function activityFrames(category: CategoryKey): Frame[] | null {
  switch (category) {
    case 'sports':
      return BENCH_FRAMES;
    case 'academics':
    case 'work':
      return STUDY_FRAMES;
    default:
      return null;
  }
}

export function activityLabel(category: CategoryKey): string {
  switch (category) {
    case 'sports':
      return 'Training hard';
    case 'academics':
      return 'Studying';
    case 'work':
      return 'Deep work';
    default:
      return 'Resting';
  }
}
