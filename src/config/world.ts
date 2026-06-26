import type { Region, Stage } from '@/types';

export const REGIONS: Region[] = [
  {
    id: 'marsh',
    name: 'The Sluggish Marsh',
    theme: 'str',
    blurb: 'Where good intentions sink into mud. Shake off the sloth.',
    stages: [
      {
        id: 'marsh_1',
        name: 'Mire Path',
        enemyIds: ['sloth_imp', 'distraction_sprite'],
        recommendedPower: 12,
        energyCost: 1,
        firstClearGold: 20,
        firstClearXp: 20,
      },
      {
        id: 'marsh_2',
        name: 'Bog of Habits',
        enemyIds: ['distraction_sprite', 'junk_goblin'],
        recommendedPower: 20,
        energyCost: 1,
        firstClearGold: 30,
        firstClearXp: 30,
      },
      {
        id: 'marsh_boss',
        name: "Dragon's Hollow",
        enemyIds: ['junk_goblin'],
        bossId: 'snooze_dragon',
        recommendedPower: 32,
        energyCost: 2,
        firstClearGold: 80,
        firstClearXp: 90,
      },
    ],
  },
  {
    id: 'doubtwood',
    name: 'The Doubtwood',
    theme: 'int',
    blurb: 'A forest of whispers that says you cannot. Prove it wrong.',
    stages: [
      {
        id: 'wood_1',
        name: 'Whispering Trail',
        enemyIds: ['doubt_wraith', 'excuse_goblin'],
        recommendedPower: 45,
        energyCost: 2,
        firstClearGold: 50,
        firstClearXp: 55,
      },
      {
        id: 'wood_2',
        name: 'Sleepless Grove',
        enemyIds: ['insomnia_shade', 'doubt_wraith'],
        recommendedPower: 60,
        energyCost: 2,
        firstClearGold: 65,
        firstClearXp: 70,
      },
      {
        id: 'wood_boss',
        name: 'Hall of Excuses',
        enemyIds: ['excuse_goblin'],
        bossId: 'avatar_of_excuses',
        recommendedPower: 85,
        energyCost: 3,
        firstClearGold: 160,
        firstClearXp: 180,
      },
    ],
  },
  {
    id: 'emberwastes',
    name: 'The Ember Wastes',
    theme: 'fortune',
    blurb: 'The final, scorching trial. Only the resolute pass through.',
    stages: [
      {
        id: 'ember_1',
        name: 'Ashen Road',
        enemyIds: ['debt_specter', 'temptation_devil'],
        recommendedPower: 120,
        energyCost: 3,
        firstClearGold: 110,
        firstClearXp: 120,
      },
      {
        id: 'ember_2',
        name: 'Furnace Steppe',
        enemyIds: ['temptation_devil', 'burnout_behemoth'],
        recommendedPower: 150,
        energyCost: 3,
        firstClearGold: 140,
        firstClearXp: 150,
      },
      {
        id: 'ember_boss',
        name: 'The Last Wall',
        enemyIds: ['burnout_behemoth'],
        bossId: 'the_great_resistance',
        recommendedPower: 200,
        energyCost: 4,
        firstClearGold: 320,
        firstClearXp: 360,
      },
    ],
  },
];

export const ALL_STAGES: Stage[] = REGIONS.flatMap((r) => r.stages);

export const STAGE_BY_ID: Record<string, Stage> = Object.fromEntries(
  ALL_STAGES.map((s) => [s.id, s]),
);

export const REGION_BY_ID: Record<string, Region> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r]),
);

export const REGION_OF_STAGE: Record<string, Region> = Object.fromEntries(
  REGIONS.flatMap((r) => r.stages.map((s) => [s.id, r])),
);

/** A stage is unlocked if it's the first, or the previous stage is cleared. */
export function isStageUnlocked(stageId: string, clearedStages: string[]): boolean {
  const idx = ALL_STAGES.findIndex((s) => s.id === stageId);
  if (idx <= 0) return true;
  return clearedStages.includes(ALL_STAGES[idx - 1].id);
}
