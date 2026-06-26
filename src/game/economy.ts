import type { GameState, ItemSlot } from '@/types';
import { ITEMS } from '@/config/items';
import { SKILL_BY_ID } from '@/config/skills';
import { deriveStats } from './stats';
import { grant, normalize } from './core';

export interface ActionResult {
  ok: boolean;
  message: string;
}

export function ownsItem(state: GameState, itemId: string): boolean {
  if (Object.values(state.equipment).includes(itemId)) return true;
  const entry = state.inventory.find((i) => i.itemId === itemId);
  return !!entry && entry.qty > 0;
}

function addToInventory(state: GameState, itemId: string, qty = 1): void {
  const entry = state.inventory.find((i) => i.itemId === itemId);
  if (entry) entry.qty += qty;
  else state.inventory.push({ itemId, qty });
}

export function removeFromInventory(state: GameState, itemId: string, qty = 1): void {
  const entry = state.inventory.find((i) => i.itemId === itemId);
  if (!entry) return;
  entry.qty -= qty;
  if (entry.qty <= 0) state.inventory = state.inventory.filter((i) => i.itemId !== itemId);
}

// --- Shop (gold → items) ---------------------------------------------------

export function buyItem(state: GameState, itemId: string): ActionResult {
  const item = ITEMS[itemId];
  if (!item) return { ok: false, message: 'Unknown item.' };
  if (item.cost <= 0) return { ok: false, message: 'Not for sale.' };
  if (state.hero.gold < item.cost) return { ok: false, message: 'Not enough Gold.' };
  if (item.kind === 'gear' && ownsItem(state, itemId)) {
    return { ok: false, message: 'You already own this.' };
  }
  grant(state, { gold: -item.cost, reason: `shop:${itemId}`, applyMultipliers: false });
  addToInventory(state, itemId, 1);
  return { ok: true, message: `Bought ${item.name}.` };
}

// --- Equipment -------------------------------------------------------------

export function equipItem(state: GameState, itemId: string): ActionResult {
  const item = ITEMS[itemId];
  if (!item || item.kind !== 'gear' || !item.slot) return { ok: false, message: 'Cannot equip.' };
  if (!ownsItem(state, itemId)) return { ok: false, message: 'You do not own this.' };
  state.equipment[item.slot] = itemId;
  normalize(state);
  return { ok: true, message: `Equipped ${item.name}.` };
}

export function unequipSlot(state: GameState, slot: ItemSlot): void {
  delete state.equipment[slot];
  normalize(state);
}

// --- Skill trees -----------------------------------------------------------

export function skillPrereqsMet(state: GameState, skillId: string): boolean {
  const node = SKILL_BY_ID[skillId];
  if (!node) return false;
  return (node.requires ?? []).every((r) => state.unlockedSkills.includes(r));
}

export function canUnlockSkill(state: GameState, skillId: string): ActionResult {
  const node = SKILL_BY_ID[skillId];
  if (!node) return { ok: false, message: 'Unknown skill.' };
  if (state.unlockedSkills.includes(skillId)) return { ok: false, message: 'Already unlocked.' };
  if (!skillPrereqsMet(state, skillId)) return { ok: false, message: 'Requires earlier skills.' };
  if (state.hero.gold < node.cost) return { ok: false, message: 'Not enough Gold.' };
  return { ok: true, message: 'Ready to unlock.' };
}

export function unlockSkill(state: GameState, skillId: string): ActionResult {
  const check = canUnlockSkill(state, skillId);
  if (!check.ok) return check;
  const node = SKILL_BY_ID[skillId];
  grant(state, { gold: -node.cost, reason: `skill:${skillId}`, applyMultipliers: false });
  state.unlockedSkills.push(skillId);
  normalize(state);
  return { ok: true, message: `Learned ${node.name}!` };
}

// --- Consumables used outside battle --------------------------------------

export function useConsumable(state: GameState, itemId: string): ActionResult {
  const item = ITEMS[itemId];
  if (!item?.consumable) return { ok: false, message: 'Not usable.' };
  const owned = state.inventory.find((i) => i.itemId === itemId);
  if (!owned || owned.qty <= 0) return { ok: false, message: 'None left.' };
  const d = deriveStats(state);
  const c = item.consumable;
  if (c.effect === 'heal') {
    if (state.hero.hp >= d.maxHp) return { ok: false, message: 'Already at full HP.' };
    state.hero.hp = Math.min(d.maxHp, state.hero.hp + c.magnitude);
  } else if (c.effect === 'energy') {
    if (state.hero.energy >= d.maxEnergy) return { ok: false, message: 'Energy already full.' };
    state.hero.energy = Math.min(d.maxEnergy, state.hero.energy + c.magnitude);
  } else {
    return { ok: false, message: 'Only usable in battle.' };
  }
  removeFromInventory(state, itemId, 1);
  return { ok: true, message: `Used ${item.name}.` };
}

// --- Real-life rewards -----------------------------------------------------

export function redeemShopReward(state: GameState, rewardId: string): ActionResult {
  const r = state.rewards.find((x) => x.id === rewardId);
  if (!r || r.type !== 'shop') return { ok: false, message: 'Not found.' };
  if (r.redeemedAt) return { ok: false, message: 'Already redeemed.' };
  if (state.hero.gold < r.cost) return { ok: false, message: 'Not enough Gold.' };
  grant(state, { gold: -r.cost, reason: `reward:${rewardId}`, applyMultipliers: false });
  r.redeemedAt = new Date().toISOString();
  return { ok: true, message: `Enjoy: ${r.name}!` };
}

export function depositSavings(state: GameState, rewardId: string, amount: number): ActionResult {
  const r = state.rewards.find((x) => x.id === rewardId);
  if (!r || r.type !== 'savings') return { ok: false, message: 'Not found.' };
  const room = Math.max(0, r.cost - r.saved);
  const put = Math.min(amount, room, state.hero.gold);
  if (put <= 0) return { ok: false, message: 'Nothing to deposit.' };
  grant(state, { gold: -put, reason: `savings:${rewardId}`, applyMultipliers: false });
  r.saved += put;
  return { ok: true, message: `Saved ${put} Gold toward ${r.name}.` };
}

export function redeemSavings(state: GameState, rewardId: string): ActionResult {
  const r = state.rewards.find((x) => x.id === rewardId);
  if (!r || r.type !== 'savings') return { ok: false, message: 'Not found.' };
  if (r.redeemedAt) return { ok: false, message: 'Already redeemed.' };
  if (r.saved < r.cost) return { ok: false, message: 'Keep saving!' };
  r.redeemedAt = new Date().toISOString();
  return { ok: true, message: `Redeemed: ${r.name}!` };
}
