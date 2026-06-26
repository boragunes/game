import type { ItemDef, ItemStats } from '@/types';

const LABEL: Record<keyof ItemStats, string> = {
  attack: 'ATK',
  defense: 'DEF',
  hp: 'HP',
  mp: 'MP',
  str: 'STR',
  int: 'INT',
  focus: 'FOC',
  fortune: 'FOR',
  spirit: 'SPR',
};

const ORDER: (keyof ItemStats)[] = ['attack', 'defense', 'hp', 'mp', 'str', 'int', 'focus', 'fortune', 'spirit'];

export function formatItemStats(item: ItemDef): string {
  if (item.consumable) {
    const c = item.consumable;
    const map: Record<string, string> = {
      heal: `Heal ${c.magnitude} HP`,
      restore_mp: `+${c.magnitude} MP`,
      revive: 'Revive',
      cure: 'Cure',
      energy: `+${c.magnitude} ⚡`,
    };
    return map[c.effect] ?? '';
  }
  if (!item.stats) return '';
  return ORDER.filter((k) => item.stats?.[k])
    .map((k) => `${LABEL[k]} +${item.stats![k]}`)
    .join('  ');
}
