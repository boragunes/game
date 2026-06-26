import { breathe, type Frame } from './engine';

// Original pixel creatures (~16 wide). Each is one idle frame; breathe() adds a
// 2-frame bob. Recolored per enemy via palette overrides where useful.

const SLIME: Frame = [
  '                ',
  '                ',
  '      ....      ',
  '    ..eeee..    ',
  '   .eeeeeeee.   ',
  '  .eeeeeeeeee.  ',
  '  .eekwekweee.  ',
  '  .eeeeeeeeee.  ',
  '  .eeeWWWWeee.  ',
  '  .eEeeeeeeEe.  ',
  '  .eeeeeeeeee.  ',
  '   .EEEEEEEE.   ',
  '    ........    ',
  '                ',
];

const IMP: Frame = [
  '     r    r     ',
  '     rr  rr     ',
  '     .rrrr.     ',
  '    .rrrrrr.    ',
  '    .rkrrkr.    ',
  '    .rrrrrr.    ',
  '    .r.rr.r.    ',
  '   ..rrrrrr..   ',
  '  .r.rrrrrr.r.  ',
  '  .r.rrrrrr.r.  ',
  '    .rr..rr.    ',
  '    .n.  .n.    ',
  '    ..    ..    ',
  '                ',
];

const GHOST: Frame = [
  '                ',
  '     ......     ',
  '   ..xxxxxx..   ',
  '  .xxxxxxxxxx.  ',
  '  .xxxxxxxxxx.  ',
  '  .xxwkxxwkxx.  ',
  '  .xxxxxxxxxx.  ',
  '  .xxxxxxxxxx.  ',
  '  .xxxxxxxxxx.  ',
  '  .xxxxxxxxxx.  ',
  '  .x.xx.xx.xx.  ',
  '  . .  .  . . . ',
  '                ',
  '                ',
];

const SKULL: Frame = [
  '                ',
  '     ......     ',
  '   ..zzzzzz..   ',
  '  .zzzzzzzzzz.  ',
  '  .zzzzzzzzzz.  ',
  '  .z.kk..kk.z.  ',
  '  .zz.kk.kk.z.  ',
  '  .zzzzzzzzzz.  ',
  '  .zzz.zz.zzz.  ',
  '   .zzzzzzzz.   ',
  '   .z.z.z.z.z   ',
  '    ........    ',
  '                ',
  '                ',
];

const GOLEM: Frame = [
  '                ',
  '    ........    ',
  '   .MMMMMMMM.   ',
  '   .MMMMMMMM.   ',
  '  .MMrMMMMrMM.  ',
  '  .MMMMMMMMMM.  ',
  ' ..MMMMMMMMMM.. ',
  '.MMMMMMMMMMMMMM.',
  '.MM.MMMMMMMM.MM.',
  '.MM.MMMMMMMM.MM.',
  ' .. .MMMMMM. .. ',
  '    .MM..MM.    ',
  '    .M.  .M.    ',
  '   ...    ...   ',
];

const DRAGON: Frame = [
  '   r        r   ',
  '   rr      rr   ',
  '  .rEr....rEr.  ',
  '  .rEEEEEEEEr.  ',
  ' ..EEEEEEEEEE.. ',
  '.EEEgEEEEggEEE.',
  '.EEEEEEEEEEEEEE.',
  '.EEkEEEEEEEEkEE.',
  ' .EEEEEEEEEEEE. ',
  '  .EE.EEEE.EE.  ',
  '  .E..EEEE..E.  ',
  '   . .E..E. .   ',
  '     ..  ..     ',
  '                ',
];

export const CREATURES: Record<string, Frame> = {
  slime: SLIME,
  imp: IMP,
  ghost: GHOST,
  skull: SKULL,
  golem: GOLEM,
  dragon: DRAGON,
};

/** Animated frames for a creature key (falls back to slime). */
export function creatureFrames(key: string): Frame[] {
  return breathe(CREATURES[key] ?? SLIME);
}

// Map each enemy id → creature sprite.
export const ENEMY_SPRITE: Record<string, string> = {
  sloth_imp: 'slime',
  distraction_sprite: 'ghost',
  junk_goblin: 'imp',
  snooze_dragon: 'dragon',
  doubt_wraith: 'ghost',
  excuse_goblin: 'imp',
  insomnia_shade: 'skull',
  avatar_of_excuses: 'imp',
  debt_specter: 'skull',
  temptation_devil: 'imp',
  burnout_behemoth: 'golem',
  the_great_resistance: 'dragon',
};

export function enemyCreatureKey(enemyId: string): string {
  if (enemyId.startsWith('questboss')) return 'golem';
  return ENEMY_SPRITE[enemyId] ?? 'slime';
}

export function enemyFrames(enemyId: string): Frame[] {
  return creatureFrames(enemyCreatureKey(enemyId));
}
