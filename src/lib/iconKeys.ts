import type { Ability, ItemDef } from '@/types';

/** Pixel-icon key for an item, by slot/effect. */
export function itemIconKey(item: ItemDef): string {
  if (item.consumable) {
    switch (item.consumable.effect) {
      case 'heal':
        return 'potion';
      case 'restore_mp':
        return 'drop';
      case 'energy':
        return 'bolt';
      default:
        return 'sparkle';
    }
  }
  switch (item.slot) {
    case 'weapon':
      return 'sword';
    case 'armor':
      return 'shield';
    case 'trinket':
      return 'ring';
    default:
      return 'star';
  }
}

/** Pixel-icon key for a battle ability, by kind. */
export function abilityIconKey(a: Ability): string {
  switch (a.kind) {
    case 'heal':
      return 'heart';
    case 'buff':
      return 'shield';
    case 'debuff':
      return 'skull';
    default:
      return a.scaleStat === 'int' || a.scaleStat === 'spirit' ? 'sparkle' : 'sword';
  }
}
