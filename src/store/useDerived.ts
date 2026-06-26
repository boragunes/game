import { useMemo } from 'react';
import { useGame } from './gameStore';
import { deriveStats } from '@/game/stats';
import { levelInfo } from '@/game/core';
import type { DerivedStats, GameState } from '@/types';

/** Memoized derived combat stats for the current hero. */
export function useDerived(): DerivedStats | null {
  const state = useGame((s) => s.state);
  return useMemo(() => (state ? deriveStats(state) : null), [state]);
}

export function useLevel() {
  const xp = useGame((s) => s.state?.hero.xp ?? 0);
  return useMemo(() => levelInfo(xp), [xp]);
}

/** Convenience: the loaded game state (throws-free; may be null while loading). */
export function useStateMaybe(): GameState | null {
  return useGame((s) => s.state);
}
