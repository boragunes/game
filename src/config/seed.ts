import type {
  CategoryKey,
  Difficulty,
  GameState,
  Habit,
  Quest,
  Reward,
} from '@/types';
import { BALANCE } from './balance';
import { uid } from '@/lib/id';
import { todayStr } from '@/lib/date';

let order = 0;
const next = () => order++;

interface HabitOpts {
  isNegative?: boolean;
  auto?: boolean;
  weeklyTarget?: number;
  everyDays?: number;
  measured?: boolean;
  unit?: string;
  xpPerUnit?: number;
  goldPerUnit?: number;
  maxUnits?: number;
  rewardMode?: Habit['rewardMode'];
}

function habit(
  category: CategoryKey,
  name: string,
  icon: string,
  difficulty: Difficulty,
  cadence: Habit['cadence'] = 'daily',
  opts: HabitOpts = {},
): Habit {
  const r = BALANCE.habitReward[difficulty];
  const measured = !!opts.measured;
  return {
    id: uid('hab'),
    category,
    name,
    icon,
    cadence,
    weeklyTarget: cadence === 'weekly' ? opts.weeklyTarget ?? 3 : undefined,
    everyDays: cadence === 'interval' ? opts.everyDays ?? 2 : undefined,
    isNegative: opts.isNegative ?? false,
    auto: opts.isNegative ? opts.auto : undefined,
    difficulty,
    xp: r.xp,
    gold: r.gold,
    measured,
    unit: measured ? opts.unit : undefined,
    xpPerUnit: measured ? opts.xpPerUnit : undefined,
    goldPerUnit: measured ? opts.goldPerUnit : undefined,
    maxUnits: measured ? opts.maxUnits : undefined,
    rewardMode: measured ? opts.rewardMode ?? 'value' : undefined,
    createdAt: new Date().toISOString(),
    archived: false,
    sortOrder: next(),
  };
}

function quest(
  category: CategoryKey,
  title: string,
  difficulty: Difficulty,
  steps: string[],
  opts: { isBoss?: boolean; description?: string } = {},
): Quest {
  const r = BALANCE.questReward[difficulty];
  return {
    id: uid('qst'),
    category,
    title,
    description: opts.description,
    steps: steps.map((label) => ({ id: uid('stp'), label, done: false })),
    status: 'active',
    difficulty,
    xp: r.xp,
    gold: r.gold,
    isBoss: opts.isBoss ?? true,
    createdAt: new Date().toISOString(),
    sortOrder: next(),
  };
}

function reward(type: Reward['type'], name: string, icon: string, cost: number): Reward {
  return {
    id: uid('rwd'),
    type,
    name,
    icon,
    cost,
    saved: 0,
    createdAt: new Date().toISOString(),
    sortOrder: next(),
  };
}

// ============================ Bora's plan ============================

export function seedHabits(): Habit[] {
  return [
    // --- Fitness (Sports) ---
    habit('sports', 'Weight Training', 'dumbbell', 3, 'interval', { everyDays: 3 }),
    habit('sports', 'Zone 2 Run', 'shoe', 2, 'interval', {
      everyDays: 4,
      measured: true,
      unit: 'km',
      xpPerUnit: 6,
      goldPerUnit: 4,
      maxUnits: 15,
    }),
    habit('sports', 'Progressive Overload (+0.5kg)', 'sword', 2, 'weekly', { weeklyTarget: 1 }),
    habit('sports', 'Weigh-in', 'heart', 2, 'weekly', {
      measured: true,
      unit: 'kg',
      rewardMode: 'decrease',
      xpPerUnit: 120,
      goldPerUnit: 80,
    }),

    // --- Academics ---
    habit('academics', 'Read an Article', 'book', 2, 'daily', {
      measured: true,
      unit: 'min',
      xpPerUnit: 1,
      goldPerUnit: 1,
      maxUnits: 120,
    }),
    habit('academics', 'Slam Handbook', 'scroll', 2, 'daily', {
      measured: true,
      unit: 'min',
      xpPerUnit: 1,
      goldPerUnit: 1,
      maxUnits: 120,
    }),

    // --- Work / Research ---
    habit('work', 'Own Work / Research', 'target', 3, 'daily', {
      measured: true,
      unit: 'min',
      xpPerUnit: 1,
      goldPerUnit: 1,
      maxUnits: 240,
    }),

    // --- Finances: gains ---
    habit('finances', 'Cafeteria Meal', 'apple', 1, 'daily', {
      measured: true,
      unit: 'meals',
      xpPerUnit: 6,
      goldPerUnit: 6,
      maxUnits: 4,
    }),
    habit('finances', 'Campus Gym Visit', 'dumbbell', 1, 'daily', {
      measured: true,
      unit: 'visits',
      xpPerUnit: 8,
      goldPerUnit: 6,
      maxUnits: 2,
    }),
    // --- Finances: losses (per occurrence) ---
    habit('finances', 'Outside Takeout', 'bag', 2, 'daily', {
      isNegative: true,
      measured: true,
      unit: 'orders',
      xpPerUnit: 6,
      goldPerUnit: 10,
    }),
    habit('finances', 'Courier Groceries', 'bag', 2, 'daily', {
      isNegative: true,
      measured: true,
      unit: 'orders',
      xpPerUnit: 5,
      goldPerUnit: 8,
    }),
    habit('finances', 'Starbucks Coffee', 'drop', 1, 'daily', {
      isNegative: true,
      measured: true,
      unit: 'cups',
      xpPerUnit: 4,
      goldPerUnit: 8,
    }),
    habit('finances', 'Aggressive Driving', 'close', 2, 'daily', {
      isNegative: true,
      measured: true,
      unit: 'times',
      xpPerUnit: 5,
      goldPerUnit: 6,
    }),
    habit('finances', 'Big Purchase (>1000 TL)', 'coin', 3, 'daily', {
      isNegative: true,
      measured: true,
      unit: 'items',
      xpPerUnit: 25,
      goldPerUnit: 45,
    }),

    // --- Life / Others ---
    habit('others', 'No Masturbation', 'flame', 2, 'daily', { isNegative: true, auto: true }),
    habit('others', 'No Binge Eating', 'apple', 2, 'daily', { isNegative: true, auto: true }),
    habit('others', 'No Junk Food', 'apple', 1, 'daily', { isNegative: true, auto: true }),
    habit('others', 'Sleep 8h (00:00–08:00)', 'moon', 2, 'daily'),
  ];
}

export function seedQuests(): Quest[] {
  return [
    quest('sports', 'Breakthrough: Reach 90 kg', 3, [
      'Track weight every week',
      'Hold a steady deficit',
      'Hit 90.0 kg',
    ], { description: 'The big one. Whittle it down half a kilo at a time.' }),
    quest('academics', 'Breakthrough: Finish the Rejected IROS Paper', 3, [
      'Digest reviewer comments',
      'Rework the results',
      'Polish & resubmit',
    ]),
    quest('academics', 'Breakthrough: Groundwork for a New Article', 3, [
      'Choose the topic',
      'Literature review',
      'Outline & first draft',
    ]),
    quest('finances', 'Breakthrough: Pay Off All Debts', 3, [
      'List every debt',
      'Build a payoff plan',
      'Clear them all',
    ]),
  ];
}

export function seedRewards(): Reward[] {
  return [
    reward('shop', 'Guilt-free Gaming Hour', 'gift', 150),
    reward('shop', 'Movie Night', 'sparkle', 300),
    reward('shop', 'Favorite Cheat Meal', 'apple', 450),
    reward('savings', 'New Headphones', 'gift', 8000),
    reward('savings', 'Weekend Trip', 'sparkle', 20000),
  ];
}

const ZERO_STAT_XP: Record<CategoryKey, number> = {
  sports: 0,
  academics: 0,
  work: 0,
  finances: 0,
  others: 0,
};

/** A fresh game state with Bora's plan. Onboarding sets the hero. */
export function makeSeedState(): GameState {
  const now = new Date().toISOString();
  order = 0;
  return {
    version: 1,
    createdAt: now,
    onboarded: false,
    hero: {
      name: 'Hero',
      appearance: { spriteSet: 'hero', tint: '#f2c14e' },
      level: 1,
      xp: 0,
      gold: 50,
      hp: 50,
      energy: BALANCE.baseEnergy,
      createdAt: now,
    },
    statXp: { ...ZERO_STAT_XP },
    habits: seedHabits(),
    habitLogs: [],
    quests: seedQuests(),
    unlockedSkills: [],
    inventory: [
      { itemId: 'wooden_sword', qty: 1 },
      { itemId: 'cloth_tunic', qty: 1 },
      { itemId: 'potion_small', qty: 3 },
    ],
    equipment: { weapon: 'wooden_sword', armor: 'cloth_tunic' },
    rewards: seedRewards(),
    world: { clearedStages: [], clearedEnemies: [], currentRegion: 'marsh' },
    ledger: [],
    categoryOverrides: {},
    settings: {
      gameName: 'Realm of Resolve',
      sfxEnabled: true,
      notificationsEnabled: false,
      reminderTime: '20:30',
    },
    lastSeenDate: todayStr(),
    lastSeenTs: now,
  };
}
