import type { Category, CategoryKey, StatKey } from '@/types';

export const CATEGORIES: Category[] = [
  {
    key: 'sports',
    name: 'Sports',
    stat: 'str',
    statName: 'Strength',
    color: 'str',
    icon: 'sword',
    blurb: 'Train your body — workouts, movement, conditioning.',
  },
  {
    key: 'academics',
    name: 'Academics',
    stat: 'int',
    statName: 'Intellect',
    color: 'int',
    icon: 'book',
    blurb: 'Master your degree — study, research, reading.',
  },
  {
    key: 'work',
    name: 'Work',
    stat: 'focus',
    statName: 'Focus',
    color: 'focus',
    icon: 'gear',
    blurb: 'Sharpen your craft — deep work, shipping, output.',
  },
  {
    key: 'finances',
    name: 'Finances',
    stat: 'fortune',
    statName: 'Fortune',
    color: 'fortune',
    icon: 'coin',
    blurb: 'Grow your wealth — saving, budgeting, investing.',
  },
  {
    key: 'others',
    name: 'Others',
    stat: 'spirit',
    statName: 'Spirit',
    color: 'spirit',
    icon: 'moon',
    blurb: 'Tend yourself — sleep, mindfulness, relationships.',
  },
];

export const CATEGORY_BY_KEY: Record<CategoryKey, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c]),
) as Record<CategoryKey, Category>;

export const STAT_OF_CATEGORY: Record<CategoryKey, StatKey> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.stat]),
) as Record<CategoryKey, StatKey>;

export const CATEGORY_OF_STAT: Record<StatKey, CategoryKey> = Object.fromEntries(
  CATEGORIES.map((c) => [c.stat, c.key]),
) as Record<StatKey, CategoryKey>;

export const STAT_KEYS: StatKey[] = CATEGORIES.map((c) => c.stat);

export const STAT_NAME: Record<StatKey, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.stat, c.statName]),
) as Record<StatKey, string>;

/** Hex equivalents of the Tailwind palette (for canvas / inline use). */
export const COLOR_HEX: Record<string, string> = {
  str: '#c0392b',
  int: '#2e6fb0',
  focus: '#d98e2b',
  fortune: '#2e9e5b',
  spirit: '#7e57c2',
  hp: '#d4504e',
  xp: '#4a90d9',
  energy: '#6cae5a',
  gold: '#f2c14e',
  mana: '#8a6fb0',
  parchment: '#efdcab',
  wood: '#5a3a20',
  ink: '#241c14',
};

/** Class title derived from the hero's strongest stat (or balance). */
export function classTitle(stats: Record<StatKey, number>): string {
  const entries = Object.entries(stats) as [StatKey, number][];
  const max = Math.max(...entries.map(([, v]) => v));
  const min = Math.min(...entries.map(([, v]) => v));
  const total = entries.reduce((s, [, v]) => s + v, 0);
  // Balanced build → Paragon
  if (max > 0 && max - min <= Math.max(2, total * 0.12)) return 'Paragon';
  const leaders = entries.filter(([, v]) => v === max).map(([k]) => k);
  const lead = leaders[0];
  const titles: Record<StatKey, string> = {
    str: 'Warrior',
    int: 'Scholar',
    focus: 'Artisan',
    fortune: 'Merchant',
    spirit: 'Mystic',
  };
  return titles[lead] ?? 'Adventurer';
}
