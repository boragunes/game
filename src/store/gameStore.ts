import { create } from 'zustand';
import type {
  Appearance,
  CategoryKey,
  EnemyDef,
  GameState,
  HabitStatus,
  ItemSlot,
  Settings,
} from '@/types';
import { getRepository } from '@/data/repo';
import { makeSeedState, seedHabits, seedQuests, seedRewards } from '@/config/seed';
import { clone, grant, normalize, type ApplyResult } from '@/game/core';
import { processDailyReset, toggleHabit, logMeasured, setQuestStep, completeQuest } from '@/game/tasks';
import * as econ from '@/game/economy';
import * as manage from '@/game/manage';
import {
  startBattle,
  heroUseAbility,
  heroUseItem,
  heroFlee,
  type BattleState,
} from '@/game/combat';
import { deriveStats } from '@/game/stats';
import type { Ability } from '@/types';
import { ENEMIES, makeQuestBoss } from '@/config/enemies';
import { STAGE_BY_ID, isStageUnlocked } from '@/config/world';
import { uid } from '@/lib/id';
import { sfx, setSfxMuted } from '@/lib/sfx';

export interface Toast {
  id: string;
  text: string;
  tone: 'good' | 'bad' | 'info';
}

export interface RunSummary {
  victory: boolean;
  xp: number;
  gold: number;
  loot: string[];
  context: 'stage' | 'quest' | 'grind';
}

type RunContext = {
  kind: 'stage' | 'quest' | 'grind';
  stageId?: string;
  questId?: string;
  firstClear?: boolean;
  bonusXp?: number;
  bonusGold?: number;
};

interface GameStore {
  state: GameState | null;
  loaded: boolean;
  repoMode: 'local' | 'cloud';
  toasts: Toast[];
  celebrate: string | null;
  tickDaily: () => void;

  // Battle
  battle: BattleState | null;
  battleQueue: EnemyDef[];
  runRewards: { xp: number; gold: number; loot: string[] };
  runContext: RunContext | null;
  runInitialConsumables: Record<string, number>;
  runSummary: RunSummary | null;

  init: () => Promise<void>;
  hardReset: () => Promise<void>;
  importState: (next: GameState) => Promise<void>;
  loadPlan: () => void;
  pushToast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: string) => void;

  /** Apply a pure mutation to a cloned state, persist, and re-render. */
  apply: (fn: (s: GameState) => void) => void;
  /** Apply and surface an ApplyResult as toasts. */
  applyResult: (fn: (s: GameState) => ApplyResult) => ApplyResult;

  // Onboarding & settings
  onboard: (name: string, appearance: Appearance) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  // Tasks
  toggleHabitAction: (id: string, status?: HabitStatus, date?: string) => void;
  logMeasuredAction: (id: string, value: number, date?: string) => void;
  setStep: (questId: string, stepId: string, done: boolean) => void;
  completeQuestAction: (questId: string) => void;

  // Economy
  buy: (itemId: string) => void;
  equip: (itemId: string) => void;
  unequip: (slot: ItemSlot) => void;
  unlockSkillNode: (id: string) => void;
  useItemOutside: (itemId: string) => void;
  redeemReward: (id: string) => void;
  depositToSavings: (id: string, amount: number) => void;
  redeemSaving: (id: string) => void;

  // Manage (CRUD)
  createHabit: (input: manage.HabitInput) => void;
  editHabit: (id: string, patch: Partial<manage.HabitInput>) => void;
  removeHabit: (id: string) => void;
  setHabitArchived: (id: string, archived: boolean) => void;
  createQuest: (input: manage.QuestInput) => void;
  editQuest: (id: string, patch: Parameters<typeof manage.updateQuest>[2]) => void;
  removeQuest: (id: string) => void;
  createReward: (input: manage.RewardInput) => void;
  editReward: (id: string, patch: Partial<manage.RewardInput>) => void;
  removeReward: (id: string) => void;
  renameCategory: (key: CategoryKey, patch: { name?: string; icon?: string }) => void;

  // Battle
  startStageBattle: (stageId: string) => void;
  startQuestBattle: (questId: string) => void;
  startGrindBattle: (enemyId?: string) => void;
  battleAbility: (ability: Ability) => void;
  battleItem: (itemId: string) => void;
  battleFlee: () => void;
  battleAdvance: () => void;
  battleFinalize: () => void;
  battleClose: () => void;
}

const repo = getRepository();

function persist(state: GameState) {
  void repo.save(state);
}

function formatReward(r: ApplyResult): { text: string; tone: Toast['tone'] } | null {
  const parts: string[] = [];
  if (r.xp) parts.push(`${r.xp > 0 ? '+' : ''}${r.xp} XP`);
  if (r.gold) parts.push(`${r.gold > 0 ? '+' : ''}${r.gold} Gold`);
  if (r.hp) parts.push(`${r.hp > 0 ? '+' : ''}${r.hp} HP`);
  if (r.energy) parts.push(`${r.energy > 0 ? '+' : ''}${r.energy} ⚡`);
  if (parts.length === 0) return null;
  const tone: Toast['tone'] = r.gold < 0 || r.hp < 0 || r.xp < 0 ? 'bad' : 'good';
  return { text: parts.join('  '), tone };
}

export const useGame = create<GameStore>((set, get) => {
  const handleTransition = (prev: BattleState, nb: BattleState) => {
    set({ battle: nb });
    if (prev.status === 'active' && nb.status === 'won') {
      const rr = get().runRewards;
      set({
        runRewards: {
          xp: rr.xp + nb.rewards.xp,
          gold: rr.gold + nb.rewards.gold,
          loot: [...rr.loot, ...nb.rewards.loot],
        },
      });
    }
  };

  return {
  state: null,
  loaded: false,
  repoMode: repo.mode,
  toasts: [],
  celebrate: null,
  battle: null,
  battleQueue: [],
  runRewards: { xp: 0, gold: 0, loot: [] },
  runContext: null,
  runInitialConsumables: {},
  runSummary: null,

  async init() {
    let state = await repo.load();
    if (!state) {
      state = makeSeedState();
      await repo.save(state);
    }
    processDailyReset(state);

    // Idle / away progress: hero trains while you're gone (capped at 8h).
    let idleMsg: string | null = null;
    const now = Date.now();
    const last = state.lastSeenTs ? Date.parse(state.lastSeenTs) : now;
    const hours = Math.min(8, Math.max(0, (now - last) / 3_600_000));
    if (hours >= 0.5) {
      const lvl = state.hero.level;
      const xp = Math.round(hours * (4 + lvl * 2));
      const gold = Math.round(hours * (3 + lvl * 1.5));
      if (xp > 0 || gold > 0) {
        grant(state, { xp, gold, reason: 'idle', applyMultipliers: false });
        idleMsg = `Trained while away: +${xp} XP, +${gold} Gold`;
      }
    }
    state.lastSeenTs = new Date().toISOString();

    setSfxMuted(!state.settings.sfxEnabled);
    set({ state, loaded: true });
    persist(state);
    if (idleMsg) get().pushToast(idleMsg, 'good');
  },

  async hardReset() {
    await repo.clear();
    const state = makeSeedState();
    await repo.save(state);
    set({ state, battle: null, runSummary: null });
  },

  async importState(next) {
    if (!next || !next.hero || !Array.isArray(next.habits)) {
      get().pushToast('Invalid save file.', 'bad');
      return;
    }
    processDailyReset(next);
    await repo.save(next);
    setSfxMuted(!next.settings.sfxEnabled);
    set({ state: next });
    get().pushToast('Save imported!', 'good');
  },

  tickDaily() {
    const cur = get().state;
    if (!cur) return;
    const next = clone(cur);
    if (processDailyReset(next)) {
      set({ state: next });
      persist(next);
    }
  },

  loadPlan() {
    get().apply((s) => {
      s.habits = seedHabits();
      s.quests = [...s.quests.filter((q) => q.status === 'completed'), ...seedQuests()];
      s.rewards = seedRewards();
    });
    get().pushToast('Loaded your real-life plan!', 'good');
  },

  pushToast(text, tone = 'info') {
    const toast: Toast = { id: uid('t'), text, tone };
    set((s) => ({ toasts: [...s.toasts, toast] }));
    setTimeout(() => get().dismissToast(toast.id), 2600);
  },
  dismissToast(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  apply(fn) {
    const cur = get().state;
    if (!cur) return;
    const next = clone(cur);
    fn(next);
    set({ state: next });
    persist(next);
  },

  applyResult(fn) {
    const cur = get().state;
    if (!cur) return { xp: 0, gold: 0, statXp: 0, hp: 0, energy: 0, levelsGained: 0, newLevel: 1, messages: [] };
    const next = clone(cur);
    const res = fn(next);
    set({ state: next });
    persist(next);
    const f = formatReward(res);
    if (f) get().pushToast(f.text, f.tone);
    for (const m of res.messages) get().pushToast(m, 'good');
    if (res.levelsGained > 0) {
      sfx('levelup');
      set({ celebrate: `LEVEL ${res.newLevel}` });
      setTimeout(() => set({ celebrate: null }), 1700);
    } else if (res.gold > 0 || res.xp > 0) {
      sfx('coin');
    } else if (res.gold < 0 || res.hp < 0 || res.xp < 0) {
      sfx('error');
    }
    return res;
  },

  onboard(name, appearance) {
    get().apply((s) => {
      s.hero.name = name.trim() || 'Hero';
      s.hero.appearance = appearance;
      s.onboarded = true;
    });
  },

  updateSettings(patch) {
    get().apply((s) => Object.assign(s.settings, patch));
    if (patch.sfxEnabled !== undefined) setSfxMuted(!patch.sfxEnabled);
  },

  toggleHabitAction(id, status = 'done', date) {
    const res = get().applyResult((s) => toggleHabit(s, id, status, date).result);
    if (!res.xp && !res.gold && !res.hp && res.messages.length === 0) {
      get().pushToast('Unmarked', 'info');
    }
  },
  logMeasuredAction(id, value, date) {
    if (value <= 0) {
      get().apply((s) => logMeasured(s, id, value, date));
      get().pushToast('Cleared', 'info');
      return;
    }
    get().applyResult((s) => logMeasured(s, id, value, date).result);
  },
  setStep(questId, stepId, done) {
    get().apply((s) => setQuestStep(s, questId, stepId, done));
  },
  completeQuestAction(questId) {
    get().applyResult((s) => completeQuest(s, questId));
  },

  buy(itemId) {
    get().apply((s) => {
      const r = econ.buyItem(s, itemId);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
      sfx(r.ok ? 'coin' : 'error');
    });
  },
  equip(itemId) {
    get().apply((s) => {
      const r = econ.equipItem(s, itemId);
      if (!r.ok) get().pushToast(r.message, 'bad');
      sfx(r.ok ? 'confirm' : 'error');
    });
  },
  unequip(slot) {
    get().apply((s) => econ.unequipSlot(s, slot));
  },
  unlockSkillNode(id) {
    get().apply((s) => {
      const r = econ.unlockSkill(s, id);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
      sfx(r.ok ? 'unlock' : 'error');
    });
  },
  useItemOutside(itemId) {
    get().apply((s) => {
      const r = econ.useConsumable(s, itemId);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
    });
  },
  redeemReward(id) {
    get().apply((s) => {
      const r = econ.redeemShopReward(s, id);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
      sfx(r.ok ? 'victory' : 'error');
    });
  },
  depositToSavings(id, amount) {
    get().apply((s) => {
      const r = econ.depositSavings(s, id, amount);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
      sfx(r.ok ? 'coin' : 'error');
    });
  },
  redeemSaving(id) {
    get().apply((s) => {
      const r = econ.redeemSavings(s, id);
      get().pushToast(r.message, r.ok ? 'good' : 'bad');
      sfx(r.ok ? 'victory' : 'error');
    });
  },

  createHabit(input) {
    get().apply((s) => manage.addHabit(s, input));
    get().pushToast('Habit added.', 'good');
  },
  editHabit(id, patch) {
    get().apply((s) => manage.updateHabit(s, id, patch));
  },
  removeHabit(id) {
    get().apply((s) => manage.deleteHabit(s, id));
  },
  setHabitArchived(id, archived) {
    get().apply((s) => manage.archiveHabit(s, id, archived));
  },
  createQuest(input) {
    get().apply((s) => manage.addQuest(s, input));
    get().pushToast('Quest added.', 'good');
  },
  editQuest(id, patch) {
    get().apply((s) => manage.updateQuest(s, id, patch));
  },
  removeQuest(id) {
    get().apply((s) => manage.deleteQuest(s, id));
  },
  createReward(input) {
    get().apply((s) => manage.addReward(s, input));
    get().pushToast('Reward added.', 'good');
  },
  editReward(id, patch) {
    get().apply((s) => manage.updateReward(s, id, patch));
  },
  removeReward(id) {
    get().apply((s) => manage.deleteReward(s, id));
  },
  renameCategory(key, patch) {
    get().apply((s) => manage.setCategoryOverride(s, key, patch));
  },

  // ----- Battle -----
  startStageBattle(stageId) {
    const s = get().state;
    if (!s) return;
    const stage = STAGE_BY_ID[stageId];
    if (!stage) return;
    if (!isStageUnlocked(stageId, s.world.clearedStages)) {
      get().pushToast('Clear the previous stage first.', 'bad');
      return;
    }
    if (s.hero.energy < stage.energyCost) {
      get().pushToast(`Need ${stage.energyCost} ⚡ — complete tasks to recharge.`, 'bad');
      return;
    }
    const enemies: EnemyDef[] = stage.enemyIds.map((id) => ENEMIES[id]).filter(Boolean);
    if (stage.bossId && ENEMIES[stage.bossId]) enemies.push(ENEMIES[stage.bossId]);
    if (enemies.length === 0) return;

    get().apply((d) => {
      d.hero.energy = Math.max(0, d.hero.energy - stage.energyCost);
    });
    const fresh = get().state!;
    const firstClear = !fresh.world.clearedStages.includes(stageId);
    const battle = startBattle(fresh, enemies[0], { stageId });
    set({
      battle,
      battleQueue: enemies.slice(1),
      runRewards: { xp: 0, gold: 0, loot: [] },
      runInitialConsumables: { ...battle.consumedStart },
      runContext: {
        kind: 'stage',
        stageId,
        firstClear,
        bonusXp: firstClear ? stage.firstClearXp : 0,
        bonusGold: firstClear ? stage.firstClearGold : 0,
      },
      runSummary: null,
    });
  },

  startQuestBattle(questId) {
    const s = get().state;
    if (!s) return;
    const quest = s.quests.find((q) => q.id === questId);
    if (!quest) return;
    const enemy = makeQuestBoss(quest.title, 2, quest.id);
    const battle = startBattle(s, enemy, { questId });
    set({
      battle,
      battleQueue: [],
      runRewards: { xp: 0, gold: 0, loot: [] },
      runInitialConsumables: { ...battle.consumedStart },
      runContext: { kind: 'quest', questId },
      runSummary: null,
    });
  },

  startGrindBattle(enemyId) {
    const s = get().state;
    if (!s) return;
    const ENERGY = 2;
    if (s.hero.energy < ENERGY) {
      get().pushToast('Need 2 ⚡ to train — complete tasks first.', 'bad');
      return;
    }
    // default: a random already-encountered (or first) non-boss enemy
    const pool = Object.values(ENEMIES).filter((e) => !e.isBoss);
    const enemy = enemyId ? ENEMIES[enemyId] : pool[Math.floor(Math.random() * pool.length)];
    if (!enemy) return;
    get().apply((d) => {
      d.hero.energy = Math.max(0, d.hero.energy - ENERGY);
    });
    const fresh = get().state!;
    const battle = startBattle(fresh, enemy, {});
    set({
      battle,
      battleQueue: [],
      runRewards: { xp: 0, gold: 0, loot: [] },
      runInitialConsumables: { ...battle.consumedStart },
      runContext: { kind: 'grind' },
      runSummary: null,
    });
  },

  battleAbility(ability) {
    const b = get().battle;
    if (!b || b.status !== 'active') return;
    const nb = heroUseAbility(b, ability);
    handleTransition(b, nb);
  },
  battleItem(itemId) {
    const b = get().battle;
    if (!b || b.status !== 'active') return;
    const nb = heroUseItem(b, itemId);
    handleTransition(b, nb);
  },
  battleFlee() {
    const b = get().battle;
    if (!b || b.status !== 'active') return;
    const nb = heroFlee(b);
    handleTransition(b, nb);
  },

  battleAdvance() {
    const q = get().battleQueue;
    const b = get().battle;
    const s = get().state;
    if (!b || !s || q.length === 0) return;
    const next = startBattle(s, q[0], {
      stageId: b.stageId,
      questId: b.questId,
      startHp: b.hero.hp,
      startMp: b.hero.mp,
      consumables: b.consumables,
    });
    set({ battle: next, battleQueue: q.slice(1) });
  },

  battleFinalize() {
    const b = get().battle;
    const ctx = get().runContext;
    if (!b || !ctx) return;
    const victory = b.status === 'won';
    const run = get().runRewards;
    const init = get().runInitialConsumables;
    const baseXp = run.xp + (victory ? ctx.bonusXp ?? 0 : 0);
    const baseGold = run.gold + (victory ? ctx.bonusGold ?? 0 : 0);

    const fled = b.status === 'fled';
    let grantedXp = 0;
    let grantedGold = 0;

    get().apply((s) => {
      // Consume items used across the whole run.
      for (const id of Object.keys(init)) {
        const used = init[id] - (b.consumables[id] ?? 0);
        if (used > 0) econ.removeFromInventory(s, id, used);
      }

      // HP outcome: carry battle damage on win/flee; bruised-but-recoverable on defeat.
      if (victory || fled) s.hero.hp = Math.max(1, b.hero.hp);
      else s.hero.hp = Math.round(deriveStats(s).maxHp * 0.34);

      // Always grant rewards from foes actually defeated; first-clear bonus only on full victory.
      const res = grant(s, { xp: baseXp, gold: baseGold, reason: `battle:${ctx.kind}` });
      grantedXp = res.xp;
      grantedGold = res.gold;
      for (const itemId of run.loot) {
        const entry = s.inventory.find((i) => i.itemId === itemId);
        if (entry) entry.qty += 1;
        else s.inventory.push({ itemId, qty: 1 });
      }
      if (victory && ctx.kind === 'stage' && ctx.stageId && !s.world.clearedStages.includes(ctx.stageId)) {
        s.world.clearedStages.push(ctx.stageId);
      }
      if (victory && ctx.kind === 'quest' && ctx.questId) completeQuest(s, ctx.questId);
      normalize(s);
    });

    set({
      runSummary: {
        victory,
        xp: grantedXp,
        gold: grantedGold,
        loot: run.loot,
        context: ctx.kind,
      },
      battle: null,
      battleQueue: [],
    });
  },

  battleClose() {
    set({ battle: null, runSummary: null, runContext: null, battleQueue: [] });
  },
  };
});
