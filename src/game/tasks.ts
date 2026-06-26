import type {
  AppliedDelta,
  GameState,
  Habit,
  HabitLog,
  HabitStatus,
  Quest,
} from '@/types';
import { BALANCE } from '@/config/balance';
import { addDaysStr, daysBetween, todayStr, weekId } from '@/lib/date';
import { uid } from '@/lib/id';
import { grant, normalize, type ApplyResult } from './core';
import { deriveStats } from './stats';

const ZERO: AppliedDelta = { xp: 0, gold: 0, statXp: 0, hp: 0, energy: 0 };

export function logFor(state: GameState, habitId: string, date: string): HabitLog | undefined {
  return state.habitLogs.find((l) => l.habitId === habitId && l.date === date);
}

export function isHabitDoneOn(state: GameState, habitId: string, date: string): boolean {
  return logFor(state, habitId, date)?.status === 'done';
}

function doneCountInWeek(state: GameState, habitId: string, wid: string): number {
  return state.habitLogs.filter(
    (l) => l.habitId === habitId && l.status === 'done' && weekId(l.date) === wid,
  ).length;
}

/** How many times a habit was completed in the week containing `date`. */
export function doneThisWeek(state: GameState, habitId: string, date: string = todayStr()): number {
  return doneCountInWeek(state, habitId, weekId(date));
}

/** Done dates for a habit at/before `asOf`, newest first. */
function doneDatesDesc(state: GameState, habitId: string, asOf: string): string[] {
  return state.habitLogs
    .filter((l) => l.habitId === habitId && l.status === 'done' && l.date <= asOf)
    .map((l) => l.date)
    .sort()
    .reverse();
}

/** Days since the habit was last completed (null if never). */
export function daysSinceLastDone(state: GameState, habit: Habit, asOf: string = todayStr()): number | null {
  const dates = doneDatesDesc(state, habit.id, asOf);
  return dates.length ? daysBetween(dates[0], asOf) : null;
}

/** Clean streak for an auto/abstinence habit: consecutive days with no slip. */
export function abstinenceStreak(state: GameState, habit: Habit, asOf: string = todayStr()): number {
  let count = 0;
  let cursor = asOf;
  for (let i = 0; i < 1000; i++) {
    if (logFor(state, habit.id, cursor)) break; // a slip was logged
    count++;
    cursor = addDaysStr(cursor, -1);
  }
  return count;
}

/** Current streak (days/weeks/interval-completions), including today. */
export function habitStreak(state: GameState, habit: Habit, asOf: string = todayStr()): number {
  if (habit.auto && habit.isNegative) return abstinenceStreak(state, habit, asOf);

  if (habit.cadence === 'interval') {
    const gap = Math.max(1, habit.everyDays ?? 2);
    const dates = doneDatesDesc(state, habit.id, asOf);
    if (dates.length === 0) return 0;
    if (daysBetween(dates[0], asOf) > gap) return 0; // overdue → broken
    let count = 1;
    let prev = dates[0];
    for (let i = 1; i < dates.length; i++) {
      if (daysBetween(dates[i], prev) <= gap) {
        count++;
        prev = dates[i];
      } else break;
    }
    return count;
  }

  if (habit.cadence === 'weekly') {
    const target = habit.weeklyTarget ?? 1;
    let count = 0;
    let cursor = asOf;
    // current week only counts if target already met
    for (let i = 0; i < 200; i++) {
      const wid = weekId(cursor);
      if (doneCountInWeek(state, habit.id, wid) >= target) count++;
      else break;
      cursor = addDaysStr(cursor, -7);
    }
    return count;
  }
  let count = 0;
  let cursor = asOf;
  for (let i = 0; i < 1000; i++) {
    if (isHabitDoneOn(state, habit.id, cursor)) count++;
    else break;
    cursor = addDaysStr(cursor, -1);
  }
  return count;
}

/** Streak the day/period BEFORE `date` (used for completion bonus). */
function streakBefore(state: GameState, habit: Habit, date: string): number {
  if (habit.cadence === 'weekly') {
    const target = habit.weeklyTarget ?? 1;
    let count = 0;
    let cursor = addDaysStr(weekId(date), -7);
    for (let i = 0; i < 200; i++) {
      if (doneCountInWeek(state, habit.id, weekId(cursor)) >= target) count++;
      else break;
      cursor = addDaysStr(cursor, -7);
    }
    return count;
  }
  return habitStreak(state, habit, addDaysStr(date, -1));
}

export interface HabitToggleResult {
  result: ApplyResult;
  toggledOff: boolean;
  status: HabitStatus | null;
}

const emptyApply = (): ApplyResult => ({
  xp: 0,
  gold: 0,
  statXp: 0,
  hp: 0,
  energy: 0,
  levelsGained: 0,
  newLevel: 1,
  messages: [],
});

function reverseApplied(state: GameState, habit: Habit, a: AppliedDelta): void {
  grant(state, {
    xp: -a.xp,
    gold: -a.gold,
    statXp: -a.statXp,
    category: habit.category,
    hp: -a.hp,
    reason: `undo:${habit.id}`,
    applyMultipliers: false,
  });
  state.hero.energy = Math.max(0, state.hero.energy - a.energy);
  normalize(state);
}

/**
 * Toggle a habit log for a day. Re-tapping the same status clears it (undo).
 * Tapping a different status switches it. Mutates `state`.
 */
export function toggleHabit(
  state: GameState,
  habitId: string,
  status: HabitStatus = 'done',
  date: string = todayStr(),
): HabitToggleResult {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return { result: emptyApply(), toggledOff: false, status: null };

  const existing = logFor(state, habitId, date);
  if (existing) {
    if (existing.applied) reverseApplied(state, habit, existing.applied);
    state.habitLogs = state.habitLogs.filter((l) => l.id !== existing.id);
    if (existing.status === status) {
      const r = emptyApply();
      r.newLevel = state.hero.level;
      return { result: r, toggledOff: true, status: null };
    }
  }

  const applied: AppliedDelta = { ...ZERO };
  let result = emptyApply();

  if (habit.isNegative) {
    const pen = BALANCE.habitPenalty[habit.difficulty];
    result = grant(state, {
      xp: -pen.xp,
      gold: -pen.gold,
      hp: -pen.hp,
      category: habit.category,
      reason: `slip:${habit.id}`,
      applyMultipliers: false,
    });
    applied.xp = result.xp;
    applied.gold = result.gold;
    applied.hp = result.hp;
    result.messages.unshift(`Slip logged: ${habit.name}.`);
  } else if (status === 'done') {
    const bonus = 1 + Math.min(BALANCE.streakBonusCap, streakBefore(state, habit, date) * BALANCE.streakBonusPerDay);
    const baseXp = Math.round(habit.xp * bonus);
    const baseGold = Math.round(habit.gold * bonus);
    result = grant(state, {
      xp: baseXp,
      gold: baseGold,
      statXp: baseXp,
      category: habit.category,
      reason: `habit:${habit.id}`,
    });
    applied.xp = result.xp;
    applied.gold = result.gold;
    applied.statXp = result.statXp;
    // Completing life tasks earns battle energy.
    const d = deriveStats(state);
    const before = state.hero.energy;
    state.hero.energy = Math.min(d.maxEnergy, before + BALANCE.energyPerHabit);
    applied.energy = state.hero.energy - before;
    result.energy = applied.energy;
  }
  // status === 'failed' for a positive habit: just records it, no penalty.

  const log: HabitLog = {
    id: uid('log'),
    habitId,
    date,
    status,
    createdAt: new Date().toISOString(),
    applied,
  };
  state.habitLogs.push(log);
  return { result, toggledOff: false, status };
}

/**
 * Log a measured habit with a numeric value; reward scales with it.
 * value <= 0 clears the day's log. Mutates `state`.
 */
export function logMeasured(
  state: GameState,
  habitId: string,
  value: number,
  date: string = todayStr(),
): HabitToggleResult {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit || !habit.measured) return { result: emptyApply(), toggledOff: false, status: null };

  const existing = logFor(state, habitId, date);

  // For weigh-in (decrease) mode, find the previous logged value before today.
  let prevValue: number | undefined;
  if (habit.rewardMode === 'decrease') {
    const priors = state.habitLogs
      .filter((l) => l.habitId === habitId && l.value != null && l.date < date)
      .sort((a, b) => a.date.localeCompare(b.date));
    prevValue = priors.length ? priors[priors.length - 1].value : undefined;
  }

  if (existing) {
    if (existing.applied) reverseApplied(state, habit, existing.applied);
    state.habitLogs = state.habitLogs.filter((l) => l.id !== existing.id);
  }
  if (value <= 0) {
    const r = emptyApply();
    r.newLevel = state.hero.level;
    return { result: r, toggledOff: true, status: null };
  }

  const capped = habit.maxUnits && habit.maxUnits > 0 ? Math.min(value, habit.maxUnits) : value;
  const applied: AppliedDelta = { ...ZERO };
  let result = emptyApply();

  if (habit.isNegative) {
    // Penalty scales with the count entered.
    const xpPer = habit.xpPerUnit ?? Math.max(1, habit.xp);
    const goldPer = habit.goldPerUnit ?? Math.max(1, habit.gold);
    result = grant(state, {
      xp: -Math.round(capped * xpPer),
      gold: -Math.round(capped * goldPer),
      category: habit.category,
      reason: `slip:${habit.id}`,
      applyMultipliers: false,
    });
    applied.xp = result.xp;
    applied.gold = result.gold;
  } else if (habit.rewardMode === 'decrease') {
    // Reward the drop since the last entry (e.g. kg lost).
    const drop = prevValue != null ? Math.max(0, prevValue - value) : 0;
    const xpPer = habit.xpPerUnit ?? 60;
    const goldPer = habit.goldPerUnit ?? 40;
    const baseXp = Math.round(drop * xpPer);
    const baseGold = Math.round(drop * goldPer);
    result = grant(state, {
      xp: baseXp,
      gold: baseGold,
      statXp: Math.round(baseXp * 0.6),
      category: habit.category,
      reason: `measure:${habit.id}`,
    });
    applied.xp = result.xp;
    applied.gold = result.gold;
    applied.statXp = result.statXp;
    result.messages.unshift(
      drop > 0 ? `Down ${drop.toFixed(1)} ${habit.unit ?? ''}!`.trim() : `Logged ${value} ${habit.unit ?? ''}`.trim(),
    );
  } else {
    // Standard value-scaled reward.
    const xpPer = habit.xpPerUnit ?? Math.max(1, Math.round(habit.xp / 5));
    const goldPer = habit.goldPerUnit ?? Math.max(1, Math.round(habit.gold / 5));
    const bonus = 1 + Math.min(BALANCE.streakBonusCap, streakBefore(state, habit, date) * BALANCE.streakBonusPerDay);
    const baseXp = Math.max(1, Math.round(capped * xpPer * bonus));
    const baseGold = Math.max(0, Math.round(capped * goldPer * bonus));
    result = grant(state, {
      xp: baseXp,
      gold: baseGold,
      statXp: baseXp,
      category: habit.category,
      reason: `habit:${habit.id}`,
    });
    applied.xp = result.xp;
    applied.gold = result.gold;
    applied.statXp = result.statXp;
    const d = deriveStats(state);
    const before = state.hero.energy;
    state.hero.energy = Math.min(d.maxEnergy, before + BALANCE.energyPerHabit);
    applied.energy = state.hero.energy - before;
    result.energy = applied.energy;
  }

  state.habitLogs.push({
    id: uid('log'),
    habitId,
    date,
    status: 'done',
    value,
    createdAt: new Date().toISOString(),
    applied,
  });
  return { result, toggledOff: false, status: 'done' };
}

// --- Quests ----------------------------------------------------------------

export function questProgress(quest: Quest): { done: number; total: number; allDone: boolean } {
  const total = quest.steps.length;
  const done = quest.steps.filter((s) => s.done).length;
  return { done, total, allDone: total > 0 && done === total };
}

export function setQuestStep(state: GameState, questId: string, stepId: string, done: boolean): void {
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest) return;
  const step = quest.steps.find((s) => s.id === stepId);
  if (step) step.done = done;
}

/** Grant a quest's rewards and mark it completed. Mutates `state`. */
export function completeQuest(state: GameState, questId: string): ApplyResult {
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest || quest.status === 'completed') return emptyApply();
  const res = grant(state, {
    xp: quest.xp,
    gold: quest.gold,
    statXp: Math.round(quest.xp * 0.6),
    category: quest.category,
    reason: `quest:${quest.id}`,
  });
  quest.applied = { xp: res.xp, gold: res.gold, statXp: res.statXp };
  quest.status = 'completed';
  quest.completedAt = new Date().toISOString();
  res.messages.unshift(`Quest complete: ${quest.title}!`);
  return res;
}

export function reopenQuest(state: GameState, questId: string): void {
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest || quest.status !== 'completed') return;
  if (quest.applied) {
    grant(state, {
      xp: -quest.applied.xp,
      gold: -quest.applied.gold,
      statXp: -quest.applied.statXp,
      category: quest.category,
      reason: `undo-quest:${quest.id}`,
      applyMultipliers: false,
    });
    quest.applied = undefined;
  }
  quest.status = 'active';
  quest.completedAt = undefined;
}

// --- Daily reset -----------------------------------------------------------

/** Process day rollover: credit abstinence clean-days, refresh HP/energy. */
export function processDailyReset(state: GameState, now: string = todayStr()): boolean {
  if (state.lastSeenDate === now) return false;

  // Auto/abstinence clean-day accrual for each fully-elapsed day (scales with streak).
  let cursor = state.lastSeenDate;
  let guard = 0;
  while (cursor < now && guard < BALANCE.maxAutoBackfillDays) {
    for (const h of state.habits) {
      if (h.archived || !h.isNegative || !h.auto) continue;
      if (logFor(state, h.id, cursor)) continue; // a slip was logged that day
      const streak = abstinenceStreak(state, h, cursor);
      const bonus = 1 + Math.min(BALANCE.autoStreakBonusCap, streak * BALANCE.autoStreakBonusPerDay);
      const scale = 1 + (h.difficulty - 1) * 0.5;
      const xp = Math.round(BALANCE.autoCleanReward.xp * scale * bonus);
      const gold = Math.round(BALANCE.autoCleanReward.gold * scale * bonus);
      grant(state, { xp, gold, statXp: Math.round(xp * 0.5), category: h.category, reason: `clean:${h.id}` });
    }
    cursor = addDaysStr(cursor, 1);
    guard++;
  }

  const d = deriveStats(state);
  if (BALANCE.hpRegenToFull) state.hero.hp = d.maxHp;
  state.hero.energy = Math.max(state.hero.energy, BALANCE.baseEnergy);
  state.hero.energy = Math.min(state.hero.energy, d.maxEnergy);
  state.lastSeenDate = now;
  return true;
}
