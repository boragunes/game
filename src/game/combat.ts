import type {
  Ability,
  EffectType,
  EnemyDef,
  GameState,
  ItemDef,
  StatKey,
} from '@/types';
import { ITEMS } from '@/config/items';
import { deriveStats } from './stats';

export interface ActiveEffect {
  type: EffectType;
  /** Fraction for buffs/debuffs; flat per-turn for poison/regen. */
  value: number;
  turns: number;
}

export interface Combatant {
  name: string;
  icon: string;
  isHero: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  attack: number;
  defense: number;
  crit: number;
  stats: Record<StatKey, number>;
  effects: ActiveEffect[];
}

export type LogKind = 'hero' | 'enemy' | 'info' | 'crit' | 'heal' | 'loot' | 'victory' | 'defeat';

export interface BattleLogLine {
  id: number;
  text: string;
  kind: LogKind;
}

export interface FloatingNumber {
  target: 'hero' | 'enemy';
  amount: number;
  kind: 'damage' | 'heal' | 'crit' | 'miss';
}

export interface BattleState {
  hero: Combatant;
  enemy: Combatant;
  enemyDef: EnemyDef;
  round: number;
  status: 'active' | 'won' | 'lost' | 'fled';
  log: BattleLogLine[];
  /** Transient: numbers to float for the last action (UI reads then clears). */
  floats: FloatingNumber[];
  /** Consumable counts available this battle (snapshot, decremented on use). */
  consumables: Record<string, number>;
  consumedStart: Record<string, number>;
  reviveAvailable: boolean;
  reviveUsed: boolean;
  rewards: { xp: number; gold: number; loot: string[] };
  stageId?: string;
  questId?: string;
  busy: boolean; // animations in flight (UI guard)
}

let logSeq = 1;
const line = (text: string, kind: LogKind): BattleLogLine => ({ id: logSeq++, text, kind });
const rng = (min = 0.9, max = 1.12) => min + Math.random() * (max - min);

function clone(b: BattleState): BattleState {
  return structuredClone(b);
}

export interface StartOpts {
  stageId?: string;
  questId?: string;
  startHp?: number;
  startMp?: number;
  /** Carry remaining consumables forward when chaining battles in a stage. */
  consumables?: Record<string, number>;
}

export function startBattle(state: GameState, enemyDef: EnemyDef, opts: StartOpts = {}): BattleState {
  const d = deriveStats(state);
  let consumables: Record<string, number> = {};
  if (opts.consumables) {
    consumables = { ...opts.consumables };
  } else {
    for (const inv of state.inventory) {
      const item = ITEMS[inv.itemId];
      if (item?.kind === 'consumable') consumables[inv.itemId] = inv.qty;
    }
  }
  const reviveAvailable = (consumables['phoenix_down'] ?? 0) > 0;

  const hero: Combatant = {
    name: state.hero.name,
    icon: '🦸',
    isHero: true,
    hp: Math.max(1, opts.startHp ?? state.hero.hp),
    maxHp: d.maxHp,
    mp: opts.startMp ?? d.maxMp,
    maxMp: d.maxMp,
    attack: d.attack,
    defense: d.defense,
    crit: d.crit,
    stats: d.stats,
    effects: [],
  };

  const enemy: Combatant = {
    name: enemyDef.name,
    icon: enemyDef.icon,
    isHero: false,
    hp: enemyDef.hp,
    maxHp: enemyDef.hp,
    mp: 0,
    maxMp: 0,
    attack: enemyDef.attack,
    defense: enemyDef.defense,
    crit: 0.03,
    stats: { str: 0, int: 0, focus: 0, fortune: 0, spirit: 0 },
    effects: [],
  };

  return {
    hero,
    enemy,
    enemyDef,
    round: 1,
    status: 'active',
    log: [line(`A wild ${enemyDef.name} appears!`, 'info')],
    floats: [],
    consumables,
    consumedStart: { ...consumables },
    reviveAvailable,
    reviveUsed: false,
    rewards: { xp: 0, gold: 0, loot: [] },
    stageId: opts.stageId,
    questId: opts.questId,
    busy: false,
  };
}

// --- Effect helpers --------------------------------------------------------

function effectMultiplier(c: Combatant, type: EffectType): number {
  let m = 1;
  for (const e of c.effects) if (e.type === type) m *= 1 + e.value;
  return m;
}

function hasEffect(c: Combatant, type: EffectType): boolean {
  return c.effects.some((e) => e.type === type);
}

function effectiveAttack(c: Combatant): number {
  return c.attack * effectMultiplier(c, 'attack_up');
}

function effectiveDefense(c: Combatant): number {
  let def = c.defense * effectMultiplier(c, 'defense_up');
  // defense_down stores negative-ish reduction as fraction
  for (const e of c.effects) if (e.type === 'defense_down') def *= 1 - e.value;
  return Math.max(0, def);
}

function tickDots(b: BattleState, who: 'hero' | 'enemy'): void {
  const c = who === 'hero' ? b.hero : b.enemy;
  for (const e of c.effects) {
    if (e.type === 'poison') {
      const dmg = Math.max(1, Math.round(e.value));
      c.hp = Math.max(0, c.hp - dmg);
      b.floats.push({ target: who, amount: dmg, kind: 'damage' });
      b.log.push(line(`${c.name} suffers ${dmg} from a lingering wound.`, who === 'hero' ? 'enemy' : 'hero'));
    } else if (e.type === 'regen') {
      const heal = Math.max(1, Math.round(e.value));
      c.hp = Math.min(c.maxHp, c.hp + heal);
      b.floats.push({ target: who, amount: heal, kind: 'heal' });
      b.log.push(line(`${c.name} recovers ${heal} HP.`, 'heal'));
    }
  }
}

function decayEffects(c: Combatant): void {
  c.effects = c.effects
    .map((e) => ({ ...e, turns: e.turns - 1 }))
    .filter((e) => e.turns > 0);
}

function statScale(c: Combatant, stat: StatKey): number {
  return c.stats[stat] ?? 0;
}

// --- Damage / actions ------------------------------------------------------

function dealAbility(b: BattleState, ability: Ability): void {
  const hero = b.hero;
  const enemy = b.enemy;

  if (ability.kind === 'heal') {
    const heal = Math.round((ability.power * (12 + statScale(hero, ability.scaleStat) * 2)) * rng(0.95, 1.1));
    hero.hp = Math.min(hero.maxHp, hero.hp + heal);
    b.floats.push({ target: 'hero', amount: heal, kind: 'heal' });
    b.log.push(line(`${hero.name} uses ${ability.name}, healing ${heal} HP.`, 'heal'));
    if (ability.effect?.type === 'regen') {
      hero.effects.push({ type: 'regen', value: heal * ability.effect.magnitude, turns: ability.effect.turns });
    }
    return;
  }

  if (ability.kind === 'buff') {
    if (ability.effect) {
      hero.effects.push({ type: ability.effect.type, value: ability.effect.magnitude, turns: ability.effect.turns + 1 });
      b.log.push(line(`${hero.name} uses ${ability.name}!`, 'hero'));
    }
    return;
  }

  // attack / debuff-attack
  const base = (ability.usesAttack ? effectiveAttack(hero) : 0) + statScale(hero, ability.scaleStat) * 1.7;
  let raw = base * ability.power * rng();
  const isCrit = Math.random() < hero.crit;
  if (isCrit) raw *= 1.7;
  const dmg = Math.max(1, Math.round(raw - effectiveDefense(enemy)));
  enemy.hp = Math.max(0, enemy.hp - dmg);
  b.floats.push({ target: 'enemy', amount: dmg, kind: isCrit ? 'crit' : 'damage' });
  b.log.push(
    line(
      `${hero.name} uses ${ability.name}${isCrit ? ' — Critical!' : ''} for ${dmg} damage.`,
      isCrit ? 'crit' : 'hero',
    ),
  );

  if (ability.effect) {
    const e = ability.effect;
    if (e.type === 'poison') {
      enemy.effects.push({ type: 'poison', value: Math.max(2, dmg * e.magnitude), turns: e.turns });
      b.log.push(line(`${enemy.name} is burning!`, 'hero'));
    } else if (e.type === 'lifesteal') {
      const heal = Math.round(dmg * e.magnitude);
      hero.hp = Math.min(hero.maxHp, hero.hp + heal);
      b.floats.push({ target: 'hero', amount: heal, kind: 'heal' });
      b.log.push(line(`${hero.name} drains ${heal} HP.`, 'heal'));
    } else if (e.type === 'stun') {
      enemy.effects.push({ type: 'stun', value: 0, turns: 1 });
      b.log.push(line(`${enemy.name} is stunned!`, 'hero'));
    } else if (e.type === 'defense_down') {
      enemy.effects.push({ type: 'defense_down', value: e.magnitude, turns: e.turns });
      b.log.push(line(`${enemy.name}'s defense drops!`, 'hero'));
    }
  }
}

function enemyTurn(b: BattleState): void {
  const enemy = b.enemy;
  const hero = b.hero;
  if (hasEffect(enemy, 'stun')) {
    b.log.push(line(`${enemy.name} is stunned and cannot act!`, 'info'));
    return;
  }
  // weighted move pick
  const moves = b.enemyDef.moves;
  const total = moves.reduce((s, m) => s + m.weight, 0);
  let roll = Math.random() * total;
  let move = moves[0];
  for (const m of moves) {
    roll -= m.weight;
    if (roll <= 0) {
      move = m;
      break;
    }
  }
  let raw = effectiveAttack(enemy) * move.power * rng();
  const isCrit = Math.random() < enemy.crit;
  if (isCrit) raw *= 1.6;
  const dmg = Math.max(1, Math.round(raw - effectiveDefense(hero)));
  hero.hp = Math.max(0, hero.hp - dmg);
  b.floats.push({ target: 'hero', amount: dmg, kind: isCrit ? 'crit' : 'damage' });
  b.log.push(line(`${enemy.name} uses ${move.name}${isCrit ? ' — Critical!' : ''} for ${dmg} damage.`, 'enemy'));

  if (move.effect) {
    const e = move.effect;
    if (e.type === 'poison') hero.effects.push({ type: 'poison', value: Math.max(2, dmg * e.magnitude), turns: e.turns });
    else if (e.type === 'stun') hero.effects.push({ type: 'stun', value: 0, turns: 1 });
    else if (e.type === 'defense_down') hero.effects.push({ type: 'defense_down', value: e.magnitude, turns: e.turns });
  }
}

function checkRevive(b: BattleState): void {
  if (b.hero.hp > 0) return;
  if (b.reviveAvailable && !b.reviveUsed && (b.consumables['phoenix_down'] ?? 0) > 0) {
    b.consumables['phoenix_down'] -= 1;
    b.reviveUsed = true;
    b.hero.hp = Math.round(b.hero.maxHp * 0.5);
    b.log.push(line(`A Phoenix Feather revives ${b.hero.name}!`, 'heal'));
    b.floats.push({ target: 'hero', amount: b.hero.hp, kind: 'heal' });
  }
}

function rollLoot(b: BattleState): void {
  for (const drop of b.enemyDef.loot ?? []) {
    if (Math.random() < drop.chance) b.rewards.loot.push(drop.itemId);
  }
}

function resolveOutcome(b: BattleState): void {
  if (b.enemy.hp <= 0 && b.status === 'active') {
    b.status = 'won';
    b.rewards.xp = b.enemyDef.xp;
    b.rewards.gold = b.enemyDef.gold;
    rollLoot(b);
    b.log.push(line(`${b.enemy.name} is defeated!`, 'victory'));
  } else if (b.hero.hp <= 0 && b.status === 'active') {
    b.status = 'lost';
    b.log.push(line(`${b.hero.name} has fallen...`, 'defeat'));
  }
}

/** Hero uses an ability, then (if battle continues) the enemy responds. */
export function heroUseAbility(prev: BattleState, ability: Ability): BattleState {
  const b = clone(prev);
  if (b.status !== 'active') return b;
  b.floats = [];

  if (ability.mpCost > b.hero.mp) {
    b.log.push(line(`Not enough MP for ${ability.name}.`, 'info'));
    return b;
  }
  b.hero.mp -= ability.mpCost;

  // Hero start-of-turn DoTs
  tickDots(b, 'hero');
  checkRevive(b);
  resolveOutcome(b);
  if (b.status !== 'active') return b;

  if (hasEffect(b.hero, 'stun')) {
    b.log.push(line(`${b.hero.name} is stunned!`, 'info'));
  } else {
    dealAbility(b, ability);
  }
  resolveOutcome(b);
  decayEffects(b.hero);
  if (b.status !== 'active') return b;

  // Enemy turn
  tickDots(b, 'enemy');
  resolveOutcome(b);
  if (b.status !== 'active') return b;
  enemyTurn(b);
  checkRevive(b);
  resolveOutcome(b);
  decayEffects(b.enemy);

  // MP regen between rounds
  b.hero.mp = Math.min(b.hero.maxMp, b.hero.mp + 4);
  b.round += 1;
  return b;
}

export function heroUseItem(prev: BattleState, itemId: string): BattleState {
  const b = clone(prev);
  if (b.status !== 'active') return b;
  b.floats = [];
  const item: ItemDef | undefined = ITEMS[itemId];
  if (!item?.consumable || (b.consumables[itemId] ?? 0) <= 0) {
    b.log.push(line('Cannot use that now.', 'info'));
    return b;
  }
  const c = item.consumable;
  let used = true;
  if (c.effect === 'heal') {
    const heal = c.magnitude;
    b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + heal);
    b.floats.push({ target: 'hero', amount: heal, kind: 'heal' });
    b.log.push(line(`${b.hero.name} uses ${item.name} (+${heal} HP).`, 'heal'));
  } else if (c.effect === 'restore_mp') {
    b.hero.mp = Math.min(b.hero.maxMp, b.hero.mp + c.magnitude);
    b.log.push(line(`${b.hero.name} uses ${item.name} (+${c.magnitude} MP).`, 'heal'));
  } else {
    used = false;
    b.log.push(line('Cannot use that now.', 'info'));
  }
  if (!used) return b;
  b.consumables[itemId] -= 1;

  // Using an item costs your turn → enemy responds
  decayEffects(b.hero);
  tickDots(b, 'enemy');
  resolveOutcome(b);
  if (b.status !== 'active') return b;
  enemyTurn(b);
  checkRevive(b);
  resolveOutcome(b);
  decayEffects(b.enemy);
  b.hero.mp = Math.min(b.hero.maxMp, b.hero.mp + 4);
  b.round += 1;
  return b;
}

export function heroFlee(prev: BattleState): BattleState {
  const b = clone(prev);
  if (b.status !== 'active') return b;
  b.floats = [];
  // Bosses cannot be fled.
  if (b.enemyDef.isBoss) {
    b.log.push(line('You cannot flee from this foe!', 'info'));
    return b;
  }
  if (Math.random() < 0.7) {
    b.status = 'fled';
    b.log.push(line('You fled the battle.', 'info'));
  } else {
    b.log.push(line('Could not escape!', 'info'));
    tickDots(b, 'enemy');
    resolveOutcome(b);
    if (b.status === 'active') {
      enemyTurn(b);
      checkRevive(b);
      resolveOutcome(b);
      decayEffects(b.enemy);
      b.round += 1;
    }
  }
  return b;
}

/** Items consumed during the battle (to remove from real inventory on finalize). */
export function consumedItems(b: BattleState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of Object.keys(b.consumedStart)) {
    const used = b.consumedStart[id] - (b.consumables[id] ?? 0);
    if (used > 0) out[id] = used;
  }
  return out;
}
