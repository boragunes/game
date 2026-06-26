import type {
  Ability,
  DerivedStats,
  GameState,
  ItemStats,
  SkillPassive,
  StatKey,
} from '@/types';
import { BALANCE } from '@/config/balance';
import { CATEGORY_OF_STAT, STAT_KEYS } from '@/config/categories';
import { SKILL_BY_ID } from '@/config/skills';
import { ITEMS } from '@/config/items';
import { ABILITIES, BASIC_ATTACK } from '@/config/abilities';

const ZERO_STATS = (): Record<StatKey, number> => ({
  str: 0,
  int: 0,
  focus: 0,
  fortune: 0,
  spirit: 0,
});

/** Sum passive bonuses from every unlocked skill node. */
function aggregateSkillPassives(unlocked: string[]): SkillPassive & { stat: Record<StatKey, number> } {
  const acc: SkillPassive & { stat: Record<StatKey, number> } = {
    stat: ZERO_STATS(),
    hp: 0,
    mp: 0,
    energy: 0,
    attack: 0,
    defense: 0,
    goldFind: 0,
    xpBoost: 0,
    crit: 0,
  };
  for (const id of unlocked) {
    const node = SKILL_BY_ID[id];
    if (!node?.passive) continue;
    const p = node.passive;
    if (p.stat) for (const k of STAT_KEYS) acc.stat[k] += p.stat[k] ?? 0;
    acc.hp! += p.hp ?? 0;
    acc.mp! += p.mp ?? 0;
    acc.energy! += p.energy ?? 0;
    acc.attack! += p.attack ?? 0;
    acc.defense! += p.defense ?? 0;
    acc.goldFind! += p.goldFind ?? 0;
    acc.xpBoost! += p.xpBoost ?? 0;
    acc.crit! += p.crit ?? 0;
  }
  return acc;
}

/** Sum stats from all equipped gear. */
export function aggregateEquipment(state: GameState): ItemStats {
  const acc: ItemStats = {};
  for (const slot of Object.keys(state.equipment) as (keyof typeof state.equipment)[]) {
    const itemId = state.equipment[slot];
    if (!itemId) continue;
    const stats = ITEMS[itemId]?.stats;
    if (!stats) continue;
    for (const [k, v] of Object.entries(stats) as [keyof ItemStats, number][]) {
      acc[k] = (acc[k] ?? 0) + v;
    }
  }
  return acc;
}

export function deriveStats(state: GameState): DerivedStats {
  const skills = aggregateSkillPassives(state.unlockedSkills);
  const gear = aggregateEquipment(state);

  const stats = ZERO_STATS();
  for (const key of STAT_KEYS) {
    const cat = CATEGORY_OF_STAT[key];
    const fromXp = Math.floor(BALANCE.statGrowth(state.statXp[cat] ?? 0));
    stats[key] = BALANCE.baseStat + fromXp + skills.stat[key] + (gear[key] ?? 0);
  }

  const level = state.hero.level;

  const maxHp = Math.round(
    BALANCE.baseHp +
      level * BALANCE.hpPerLevel +
      stats.str * BALANCE.hpPerStr +
      (skills.hp ?? 0) +
      (gear.hp ?? 0),
  );

  const maxMp = Math.round(
    BALANCE.baseMp +
      stats.int * BALANCE.mpPerInt +
      stats.spirit * BALANCE.mpPerSpirit +
      (skills.mp ?? 0) +
      (gear.mp ?? 0),
  );

  const attack = Math.round(
    BALANCE.baseAttack +
      stats.str * BALANCE.attackPerStr +
      (skills.attack ?? 0) +
      (gear.attack ?? 0),
  );

  const defense = Math.round(
    BALANCE.baseDefense +
      stats.focus * BALANCE.defensePerFocus +
      (skills.defense ?? 0) +
      (gear.defense ?? 0),
  );

  const crit = Math.min(
    0.75,
    BALANCE.baseCrit + stats.fortune * BALANCE.critPerFortune + (skills.crit ?? 0),
  );

  const maxEnergy = Math.round(
    BALANCE.baseEnergy + level * BALANCE.energyPerLevel + (skills.energy ?? 0),
  );

  const goldFind = 1 + (skills.goldFind ?? 0);
  const xpBoost = 1 + (skills.xpBoost ?? 0);

  // Overall power rating (used to compare against stage recommendations).
  const power = Math.round(
    maxHp * 0.25 + attack * 4 + defense * 3 + maxMp * 0.3 + crit * 100,
  );

  return { stats, maxHp, maxMp, maxEnergy, attack, defense, crit, goldFind, xpBoost, power };
}

/** Abilities the hero can use in battle: basic attack + any unlocked. */
export function unlockedAbilities(state: GameState): Ability[] {
  const out: Ability[] = [BASIC_ATTACK];
  for (const id of state.unlockedSkills) {
    const node = SKILL_BY_ID[id];
    if (node?.grantsAbility && ABILITIES[node.grantsAbility]) {
      out.push(ABILITIES[node.grantsAbility]);
    }
  }
  return out;
}
