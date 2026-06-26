import type {
  CategoryKey,
  Difficulty,
  GameState,
  Habit,
  Quest,
  Reward,
  RewardType,
} from '@/types';
import { BALANCE } from '@/config/balance';
import { uid } from '@/lib/id';
import { makeQuestBoss } from '@/config/enemies';

const nextOrder = (items: { sortOrder: number }[]) =>
  items.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 1;

// --- Habits ----------------------------------------------------------------

export interface HabitInput {
  category: CategoryKey;
  name: string;
  icon: string;
  cadence: Habit['cadence'];
  weeklyTarget?: number;
  everyDays?: number;
  isNegative: boolean;
  auto?: boolean;
  difficulty: Difficulty;
  measured?: boolean;
  unit?: string;
  xpPerUnit?: number;
  goldPerUnit?: number;
  maxUnits?: number;
  rewardMode?: Habit['rewardMode'];
}

export function addHabit(state: GameState, input: HabitInput): Habit {
  const r = BALANCE.habitReward[input.difficulty];
  const measured = !!input.measured;
  const habit: Habit = {
    id: uid('hab'),
    category: input.category,
    name: input.name.trim() || 'New Habit',
    icon: input.icon || 'star',
    cadence: input.cadence,
    weeklyTarget: input.cadence === 'weekly' ? input.weeklyTarget ?? 3 : undefined,
    everyDays: input.cadence === 'interval' ? Math.max(1, input.everyDays ?? 2) : undefined,
    isNegative: input.isNegative,
    auto: input.isNegative ? !!input.auto : undefined,
    difficulty: input.difficulty,
    xp: r.xp,
    gold: r.gold,
    measured,
    unit: measured ? input.unit?.trim() || 'units' : undefined,
    xpPerUnit: measured ? Math.max(0, Math.round(input.xpPerUnit ?? 5)) : undefined,
    goldPerUnit: measured ? Math.max(0, Math.round(input.goldPerUnit ?? 3)) : undefined,
    maxUnits: measured ? input.maxUnits : undefined,
    rewardMode: measured ? input.rewardMode ?? 'value' : undefined,
    createdAt: new Date().toISOString(),
    archived: false,
    sortOrder: nextOrder(state.habits),
  };
  state.habits.push(habit);
  return habit;
}

export function updateHabit(state: GameState, id: string, patch: Partial<HabitInput>): void {
  const h = state.habits.find((x) => x.id === id);
  if (!h) return;
  Object.assign(h, patch);
  if (patch.difficulty) {
    const r = BALANCE.habitReward[patch.difficulty];
    h.xp = r.xp;
    h.gold = r.gold;
  }
  if (h.cadence !== 'weekly') h.weeklyTarget = undefined;
  else if (!h.weeklyTarget) h.weeklyTarget = 3;
}

export function archiveHabit(state: GameState, id: string, archived = true): void {
  const h = state.habits.find((x) => x.id === id);
  if (h) h.archived = archived;
}

export function deleteHabit(state: GameState, id: string): void {
  state.habits = state.habits.filter((x) => x.id !== id);
  state.habitLogs = state.habitLogs.filter((l) => l.habitId !== id);
}

// --- Quests ----------------------------------------------------------------

export interface QuestInput {
  category: CategoryKey;
  title: string;
  description?: string;
  steps: string[];
  deadline?: string;
  difficulty: Difficulty;
  isBoss: boolean;
}

export function addQuest(state: GameState, input: QuestInput): Quest {
  const r = BALANCE.questReward[input.difficulty];
  const id = uid('qst');
  const quest: Quest = {
    id,
    category: input.category,
    title: input.title.trim() || 'New Quest',
    description: input.description,
    steps: input.steps
      .filter((s) => s.trim())
      .map((label) => ({ id: uid('stp'), label: label.trim(), done: false })),
    deadline: input.deadline,
    status: 'active',
    difficulty: input.difficulty,
    xp: r.xp,
    gold: r.gold,
    isBoss: input.isBoss,
    bossEnemyId: input.isBoss ? makeQuestBoss(input.title, input.difficulty, id).id : undefined,
    createdAt: new Date().toISOString(),
    sortOrder: nextOrder(state.quests),
  };
  state.quests.push(quest);
  return quest;
}

export function updateQuest(
  state: GameState,
  id: string,
  patch: Partial<Omit<Quest, 'id' | 'steps'>> & { steps?: string[] },
): void {
  const q = state.quests.find((x) => x.id === id);
  if (!q) return;
  const { steps, ...rest } = patch;
  Object.assign(q, rest);
  if (patch.difficulty) {
    const r = BALANCE.questReward[patch.difficulty];
    q.xp = r.xp;
    q.gold = r.gold;
  }
  if (steps) {
    // Preserve done-state for steps whose label is unchanged.
    const prev = new Map(q.steps.map((s) => [s.label, s.done]));
    q.steps = steps
      .filter((s) => s.trim())
      .map((label) => ({ id: uid('stp'), label: label.trim(), done: prev.get(label.trim()) ?? false }));
  }
}

export function deleteQuest(state: GameState, id: string): void {
  state.quests = state.quests.filter((x) => x.id !== id);
}

export function abandonQuest(state: GameState, id: string): void {
  const q = state.quests.find((x) => x.id === id);
  if (q) q.status = 'abandoned';
}

// --- Rewards (real-life) ---------------------------------------------------

export interface RewardInput {
  type: RewardType;
  name: string;
  icon: string;
  cost: number;
}

export function addReward(state: GameState, input: RewardInput): Reward {
  const reward: Reward = {
    id: uid('rwd'),
    type: input.type,
    name: input.name.trim() || 'New Reward',
    icon: input.icon || '🎁',
    cost: Math.max(1, Math.round(input.cost)),
    saved: 0,
    createdAt: new Date().toISOString(),
    sortOrder: nextOrder(state.rewards),
  };
  state.rewards.push(reward);
  return reward;
}

export function updateReward(state: GameState, id: string, patch: Partial<RewardInput>): void {
  const r = state.rewards.find((x) => x.id === id);
  if (!r) return;
  Object.assign(r, patch);
  if (patch.cost != null) r.cost = Math.max(1, Math.round(patch.cost));
}

export function deleteReward(state: GameState, id: string): void {
  state.rewards = state.rewards.filter((x) => x.id !== id);
}

// --- Categories (rename / re-icon) ----------------------------------------

export function setCategoryOverride(
  state: GameState,
  key: CategoryKey,
  patch: { name?: string; icon?: string },
): void {
  state.categoryOverrides[key] = { ...state.categoryOverrides[key], ...patch };
}
