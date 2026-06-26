import type { Category, CategoryKey, GameState } from '@/types';
import { CATEGORIES, CATEGORY_BY_KEY } from '@/config/categories';

export interface CategoryView extends Category {
  /** Effective (override-aware) display name & icon. */
  displayName: string;
  displayIcon: string;
}

export function catView(state: GameState, key: CategoryKey): CategoryView {
  const base = CATEGORY_BY_KEY[key];
  const ov = state.categoryOverrides[key];
  return { ...base, displayName: ov?.name ?? base.name, displayIcon: ov?.icon ?? base.icon };
}

export function catList(state: GameState): CategoryView[] {
  return CATEGORIES.map((c) => catView(state, c.key));
}
