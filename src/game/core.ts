import type { CategoryKey, GameState, LedgerEntry, LedgerKind } from '@/types';
import { BALANCE } from '@/config/balance';
import { deriveStats } from './stats';
import { uid } from '@/lib/id';
import { todayStr } from '@/lib/date';

export function clone<T>(v: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(v)
    : JSON.parse(JSON.stringify(v));
}

// --- Leveling (hero.xp is LIFETIME total xp) -------------------------------

export interface LevelInfo {
  level: number;
  into: number; // xp into the current level
  need: number; // xp needed to reach next level
  pct: number; // 0..1 progress to next level
}

export function levelInfo(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const need = BALANCE.xpToNext(level);
    if (remaining < need) {
      return { level, into: remaining, need, pct: need ? remaining / need : 0 };
    }
    remaining -= need;
    level++;
  }
}

export function levelFromXp(totalXp: number): number {
  return levelInfo(totalXp).level;
}

/** A per-life-area level derived from that category's accumulated XP. */
export function categoryLevel(statXp: number): number {
  return 1 + Math.floor(Math.sqrt(Math.max(0, statXp) / 40));
}

/** Recompute cached level and clamp HP/Energy to current maxima. */
export function normalize(state: GameState): GameState {
  state.hero.level = levelFromXp(state.hero.xp);
  const d = deriveStats(state);
  state.hero.hp = Math.max(0, Math.min(state.hero.hp, d.maxHp));
  state.hero.energy = Math.max(0, Math.min(state.hero.energy, d.maxEnergy));
  return state;
}

// --- Ledger ---------------------------------------------------------------

export function pushLedger(
  state: GameState,
  kind: LedgerKind,
  amount: number,
  reason: string,
  category?: CategoryKey,
): void {
  if (amount === 0) return;
  const entry: LedgerEntry = {
    id: uid('lg'),
    ts: new Date().toISOString(),
    date: todayStr(),
    kind,
    amount,
    reason,
    category,
  };
  state.ledger.push(entry);
  // Keep the ledger from growing without bound (charts use recent history).
  if (state.ledger.length > 4000) state.ledger.splice(0, state.ledger.length - 4000);
}

// --- Reward / penalty application -----------------------------------------

export interface ApplyResult {
  xp: number;
  gold: number;
  statXp: number;
  hp: number;
  energy: number;
  levelsGained: number;
  newLevel: number;
  messages: string[];
}

const emptyResult = (): ApplyResult => ({
  xp: 0,
  gold: 0,
  statXp: 0,
  hp: 0,
  energy: 0,
  levelsGained: 0,
  newLevel: 1,
  messages: [],
});

export interface GrantInput {
  xp?: number;
  gold?: number;
  statXp?: number;
  category?: CategoryKey;
  hp?: number;
  energy?: number;
  reason: string;
  /** Apply gear/skill multipliers (goldFind, xpBoost). Default true. */
  applyMultipliers?: boolean;
}

/** Mutates `state`, returns what changed (for UI feedback). */
export function grant(state: GameState, input: GrantInput): ApplyResult {
  const res = emptyResult();
  const d = deriveStats(state);
  const mult = input.applyMultipliers !== false;

  const beforeLevel = state.hero.level;

  if (input.xp) {
    const amount = Math.round(input.xp * (mult && input.xp > 0 ? d.xpBoost : 1));
    state.hero.xp = Math.max(0, state.hero.xp + amount);
    res.xp = amount;
    pushLedger(state, 'xp', amount, input.reason, input.category);
  }
  if (input.statXp && input.category) {
    const amount = Math.round(input.statXp * (mult && input.statXp > 0 ? d.xpBoost : 1));
    state.statXp[input.category] = Math.max(0, (state.statXp[input.category] ?? 0) + amount);
    res.statXp = amount;
    pushLedger(state, 'stat', amount, input.reason, input.category);
  }
  if (input.gold) {
    const amount =
      input.gold > 0 && mult ? Math.round(input.gold * d.goldFind) : Math.round(input.gold);
    state.hero.gold = Math.max(0, state.hero.gold + amount);
    res.gold = amount;
    pushLedger(state, 'gold', amount, input.reason, input.category);
  }
  if (input.hp) {
    state.hero.hp = Math.max(0, state.hero.hp + input.hp);
    res.hp = input.hp;
    pushLedger(state, 'hp', input.hp, input.reason, input.category);
  }
  if (input.energy) {
    state.hero.energy = Math.max(0, state.hero.energy + input.energy);
    res.energy = input.energy;
  }

  normalize(state);

  res.newLevel = state.hero.level;
  res.levelsGained = Math.max(0, state.hero.level - beforeLevel);
  if (res.levelsGained > 0) {
    // Reward leveling up: full restore.
    const d2 = deriveStats(state);
    state.hero.hp = d2.maxHp;
    res.messages.push(
      res.levelsGained === 1
        ? `Level up! You are now level ${state.hero.level}.`
        : `Level up x${res.levelsGained}! Now level ${state.hero.level}.`,
    );
  }
  return res;
}
