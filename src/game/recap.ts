import type { CategoryKey, GameState } from '@/types';
import { CATEGORIES } from '@/config/categories';
import { addDaysStr, daysBetween, todayStr } from '@/lib/date';

export interface RecapData {
  from: string;
  to: string;
  days: number;
  totalXp: number;
  totalGold: number;
  xpByCat: Record<CategoryKey, number>;
  done: number;
  slips: number;
  clean: number;
  topCat: CategoryKey | null;
  quietCat: CategoryKey | null;
  weightDelta: number | null;
}

const inRange = (d: string, from: string, to: string) => d >= from && d <= to;

export function computeRecap(state: GameState, from: string, to: string): RecapData {
  const xpByCat = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0])) as Record<CategoryKey, number>;
  let totalXp = 0;
  let totalGold = 0;
  let clean = 0;

  for (const e of state.ledger) {
    if (!inRange(e.date, from, to)) continue;
    if (e.kind === 'xp') {
      totalXp += e.amount;
      if (e.category) xpByCat[e.category] += e.amount;
    } else if (e.kind === 'gold') {
      totalGold += e.amount;
    }
    if (e.reason.startsWith('clean:')) clean++;
  }

  let done = 0;
  let slips = 0;
  const byId = new Map(state.habits.map((h) => [h.id, h]));
  for (const l of state.habitLogs) {
    if (l.status !== 'done' || !inRange(l.date, from, to)) continue;
    const h = byId.get(l.habitId);
    if (h?.isNegative) slips++;
    else done++;
  }

  let topCat: CategoryKey | null = null;
  let quietCat: CategoryKey | null = null;
  let topV = -Infinity;
  let lowV = Infinity;
  for (const c of CATEGORIES) {
    const v = xpByCat[c.key];
    if (v > topV) { topV = v; topCat = c.key; }
    if (v < lowV) { lowV = v; quietCat = c.key; }
  }
  if (topV <= 0) topCat = null;

  let weightDelta: number | null = null;
  const weighIds = new Set(state.habits.filter((h) => h.rewardMode === 'decrease').map((h) => h.id));
  const weighLogs = state.habitLogs
    .filter((l) => l.value != null && weighIds.has(l.habitId) && inRange(l.date, from, to))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (weighLogs.length >= 2) {
    weightDelta = (weighLogs[weighLogs.length - 1].value ?? 0) - (weighLogs[0].value ?? 0);
  }

  return { from, to, days: daysBetween(from, to) + 1, totalXp, totalGold, xpByCat, done, slips, clean, topCat, quietCat, weightDelta };
}

export function dayRange(date: string = todayStr()): [string, string] {
  return [date, date];
}
export function weekRange(end: string = todayStr()): [string, string] {
  return [addDaysStr(end, -6), end];
}
export function monthRange(end: string = todayStr()): [string, string] {
  return [addDaysStr(end, -29), end];
}
