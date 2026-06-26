import type { Difficulty } from '@/types';

// ============================================================================
// Central balance knobs. Tune the whole game's feel from here.
// ============================================================================

export const BALANCE = {
  // --- Hero base stats ---
  baseStat: 3, // every stat starts here before category XP
  baseHp: 50,
  hpPerLevel: 12,
  hpPerStr: 4,
  baseMp: 20,
  mpPerInt: 2,
  mpPerSpirit: 2,
  baseAttack: 6,
  attackPerStr: 1.2,
  baseDefense: 2,
  defensePerFocus: 0.6,
  baseCrit: 0.05,
  critPerFortune: 0.004,

  // --- Energy (gates battles, earned by doing life tasks) ---
  baseEnergy: 6,
  energyPerLevel: 1,
  energyPerHabit: 1, // each completed habit grants +1 energy

  // --- Leveling ---
  // XP needed to go from level L to L+1.
  xpToNext: (level: number) => Math.round(60 + 38 * Math.pow(level, 1.45)),

  // --- Stat growth from category XP ---
  // statValue contribution = floor(statGrowth(xp)).
  statGrowth: (xp: number) => 2 * Math.sqrt(Math.max(0, xp) / 18),

  // --- Rewards by difficulty (positive habits) ---
  habitReward: {
    1: { xp: 10, gold: 5 },
    2: { xp: 20, gold: 12 },
    3: { xp: 35, gold: 24 },
  } as Record<Difficulty, { xp: number; gold: number }>,

  // --- Penalties by difficulty (negative habits / slips) ---
  habitPenalty: {
    1: { hp: 5, gold: 3, xp: 4 },
    2: { hp: 10, gold: 8, xp: 8 },
    3: { hp: 18, gold: 15, xp: 14 },
  } as Record<Difficulty, { hp: number; gold: number; xp: number }>,

  // --- Quest reward defaults by difficulty ---
  questReward: {
    1: { xp: 60, gold: 40 },
    2: { xp: 120, gold: 85 },
    3: { xp: 220, gold: 160 },
  } as Record<Difficulty, { xp: number; gold: number }>,

  // --- Streaks ---
  // Bonus multiplier on rewards from a habit's current streak (capped).
  streakBonusPerDay: 0.04,
  streakBonusCap: 0.6, // up to +60%

  // --- Auto / abstinence habits (clean-day accrual) ---
  autoCleanReward: { xp: 8, gold: 5 }, // base per clean day
  autoStreakBonusPerDay: 0.03, // clean-streak scaling
  autoStreakBonusCap: 1.5, // up to +150% for long abstinence
  maxAutoBackfillDays: 31, // cap clean-day catch-up on return

  // --- Combat ---
  mpRegenPerTurn: 4,
  fleePenaltyGold: 0,
  bossPowerMultiplier: 1.0,

  // --- Daily reset ---
  hpRegenToFull: true, // hero wakes refreshed each day (recoverable design)
} as const;

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Hard',
};

/** Cumulative XP from level 1 → given level (for charts / display). */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += BALANCE.xpToNext(l);
  return total;
}
