// ============================================================================
// Realm of Resolve — core domain types
// ============================================================================

export type CategoryKey = 'sports' | 'academics' | 'work' | 'finances' | 'others';
export type StatKey = 'str' | 'int' | 'focus' | 'fortune' | 'spirit';

export interface Category {
  key: CategoryKey;
  name: string;
  /** Combat stat this life area powers. */
  stat: StatKey;
  statName: string;
  /** Tailwind color token (also a hex in COLOR_HEX). */
  color: StatKey;
  icon: string;
  blurb: string;
}

// --- Tasks: habits & quests ------------------------------------------------

export type Cadence = 'daily' | 'weekly' | 'interval';
export type Difficulty = 1 | 2 | 3; // easy / medium / hard
export type HabitStatus = 'done' | 'failed';
export type RewardMode = 'value' | 'decrease';

export interface Habit {
  id: string;
  category: CategoryKey;
  name: string;
  icon: string;
  cadence: Cadence;
  /** For weekly habits: target completions per week. */
  weeklyTarget?: number;
  /** For interval habits: do it at least every N days (streak tolerates the gap). */
  everyDays?: number;
  /** A bad habit you log when you slip; applies a balanced penalty. */
  isNegative: boolean;
  /**
   * Auto/abstinence habit (used with isNegative): each day with no slip logged
   * auto-grants a clean-day reward that scales with the clean streak.
   */
  auto?: boolean;
  difficulty: Difficulty;
  xp: number;
  gold: number;
  /** Measured habit: reward scales with a numeric value (e.g. km run). */
  measured?: boolean;
  unit?: string; // e.g. 'km', 'pages', 'min'
  xpPerUnit?: number;
  goldPerUnit?: number;
  /** Cap on counted units (0/undefined = no cap). */
  maxUnits?: number;
  /** Measured reward mode: 'value' (×amount) or 'decrease' (×drop vs last, e.g. weigh-in). */
  rewardMode?: RewardMode;
  createdAt: string;
  archived: boolean;
  sortOrder: number;
}

export interface AppliedDelta {
  xp: number;
  gold: number;
  statXp: number;
  hp: number;
  energy: number;
}

export interface HabitLog {
  id: string;
  habitId: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  /** 'done' = completed (or, for negative habits, "it happened"). */
  status: HabitStatus;
  createdAt: string;
  /** Value entered for a measured habit (e.g. 5 km). */
  value?: number;
  /** Exact deltas applied, for precise reversal on undo. */
  applied?: AppliedDelta;
}

export type QuestStatus = 'active' | 'completed' | 'abandoned';

export interface QuestStep {
  id: string;
  label: string;
  done: boolean;
}

export interface Quest {
  id: string;
  category: CategoryKey;
  title: string;
  description?: string;
  steps: QuestStep[];
  deadline?: string; // YYYY-MM-DD
  status: QuestStatus;
  difficulty: Difficulty;
  xp: number;
  gold: number;
  /** Boss quests appear as a beatable boss on the world map. */
  isBoss: boolean;
  bossEnemyId?: string;
  createdAt: string;
  completedAt?: string;
  sortOrder: number;
  /** Reward deltas applied on completion, for reversal. */
  applied?: { xp: number; gold: number; statXp: number };
}

// --- Hero & progression ----------------------------------------------------

export interface Appearance {
  spriteSet: string; // key into HERO_SPRITES
  tint: string; // hex accent
}

export interface Hero {
  name: string;
  appearance: Appearance;
  level: number;
  xp: number; // total accumulated hero xp
  gold: number;
  /** Current HP out of battle (regenerates daily). */
  hp: number;
  /** Current battle-entry energy. */
  energy: number;
  createdAt: string;
}

export interface InventoryEntry {
  itemId: string;
  qty: number;
}

export type ItemSlot = 'weapon' | 'armor' | 'trinket';

// --- Real-life rewards -----------------------------------------------------

export type RewardType = 'shop' | 'savings';

export interface Reward {
  id: string;
  type: RewardType;
  name: string;
  icon: string;
  /** Gold price (shop) or savings target (savings). */
  cost: number;
  /** Accumulated gold for savings goals. */
  saved: number;
  redeemedAt?: string;
  createdAt: string;
  sortOrder: number;
}

// --- History ledger --------------------------------------------------------

export type LedgerKind = 'xp' | 'gold' | 'stat' | 'hp' | 'energy';

export interface LedgerEntry {
  id: string;
  ts: string; // ISO timestamp
  date: string; // YYYY-MM-DD
  kind: LedgerKind;
  category?: CategoryKey;
  amount: number; // signed
  reason: string;
}

// --- Settings & full game state -------------------------------------------

export interface Settings {
  gameName: string;
  sfxEnabled: boolean;
  notificationsEnabled: boolean;
  reminderTime: string; // 'HH:MM'
  /** Last day the morning recap popup was shown. */
  lastRecapDate?: string;
}

export interface WorldProgress {
  clearedStages: string[];
  clearedEnemies: string[];
  currentRegion: string;
}

export interface GameState {
  version: number;
  createdAt: string;
  onboarded: boolean;
  hero: Hero;
  /** XP accumulated per life category → drives the matching stat. */
  statXp: Record<CategoryKey, number>;
  habits: Habit[];
  habitLogs: HabitLog[];
  quests: Quest[];
  unlockedSkills: string[];
  inventory: InventoryEntry[];
  equipment: Partial<Record<ItemSlot, string>>;
  rewards: Reward[];
  world: WorldProgress;
  ledger: LedgerEntry[];
  categoryOverrides: Partial<Record<CategoryKey, { name?: string; icon?: string }>>;
  settings: Settings;
  /** Last local day the app processed (for daily resets). */
  lastSeenDate: string;
  /** Last time the app was open (for idle/away progress). */
  lastSeenTs?: string;
}

// --- Derived (computed) values --------------------------------------------

export interface DerivedStats {
  stats: Record<StatKey, number>;
  maxHp: number;
  maxMp: number;
  maxEnergy: number;
  attack: number;
  defense: number;
  crit: number; // 0..1
  goldFind: number; // multiplier, e.g. 1.1
  xpBoost: number; // multiplier
  power: number; // overall combat power rating
}

// ============================================================================
// Static game-design definitions (live in /config, referenced by id)
// ============================================================================

export type AbilityKind = 'attack' | 'heal' | 'buff' | 'debuff';
export type EffectType =
  | 'poison'
  | 'stun'
  | 'defense_up'
  | 'attack_up'
  | 'defense_down'
  | 'lifesteal'
  | 'regen';

export interface AbilityEffect {
  type: EffectType;
  magnitude: number;
  turns: number;
}

export interface Ability {
  id: string;
  name: string;
  description: string;
  icon: string;
  kind: AbilityKind;
  /** Base power; scaled by scaleStat. */
  power: number;
  scaleStat: StatKey;
  mpCost: number;
  effect?: AbilityEffect;
  /** True = also hits/heals based on attack instead of pure stat. */
  usesAttack?: boolean;
}

export interface SkillPassive {
  stat?: Partial<Record<StatKey, number>>;
  hp?: number;
  mp?: number;
  energy?: number;
  attack?: number;
  defense?: number;
  goldFind?: number; // additive to multiplier (0.1 = +10%)
  xpBoost?: number;
  crit?: number; // additive to crit chance (0.05 = +5%)
}

export interface SkillNode {
  id: string;
  category: CategoryKey;
  name: string;
  description: string;
  cost: number; // gold
  tier: number; // 1..n, for tree layout & gating
  requires?: string[]; // prerequisite node ids
  grantsAbility?: string; // ability id
  passive?: SkillPassive;
}

export type ItemKind = 'gear' | 'consumable';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ItemStats {
  str?: number;
  int?: number;
  focus?: number;
  fortune?: number;
  spirit?: number;
  hp?: number;
  mp?: number;
  attack?: number;
  defense?: number;
}

export interface ConsumableEffect {
  effect: 'heal' | 'restore_mp' | 'revive' | 'cure' | 'energy';
  magnitude: number;
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  kind: ItemKind;
  slot?: ItemSlot;
  rarity: Rarity;
  cost: number; // gold; 0 = not sold in shop
  stats?: ItemStats;
  consumable?: ConsumableEffect;
}

export interface EnemyMove {
  name: string;
  power: number; // multiplier on enemy attack
  effect?: AbilityEffect;
  /** Relative weight for the AI to pick this move. */
  weight: number;
}

export interface LootDrop {
  itemId: string;
  chance: number; // 0..1
}

export interface EnemyDef {
  id: string;
  name: string;
  icon: string;
  hp: number;
  attack: number;
  defense: number;
  xp: number;
  gold: number;
  isBoss: boolean;
  moves: EnemyMove[];
  loot?: LootDrop[];
  flavor?: string;
}

export interface Stage {
  id: string;
  name: string;
  /** Battles in order; last may be a boss. */
  enemyIds: string[];
  bossId?: string;
  recommendedPower: number;
  /** Energy cost to attempt. */
  energyCost: number;
  /** Reward bonus for first clear. */
  firstClearGold: number;
  firstClearXp: number;
}

export interface Region {
  id: string;
  name: string;
  theme: string;
  blurb: string;
  stages: Stage[];
}
