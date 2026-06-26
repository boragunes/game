import localforage from 'localforage';
import type { GameState } from '@/types';
import type { GameRepository } from './repository';

const KEY = 'rr-game-state';

const store = localforage.createInstance({
  name: 'realm-of-resolve',
  storeName: 'game',
  description: 'Realm of Resolve save data',
});

export class LocalRepository implements GameRepository {
  readonly mode = 'local' as const;

  async load(): Promise<GameState | null> {
    try {
      const data = await store.getItem<GameState>(KEY);
      return data ?? null;
    } catch (e) {
      console.error('Failed to load save:', e);
      // Last-ditch fallback to localStorage (in case IndexedDB is blocked).
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? (JSON.parse(raw) as GameState) : null;
      } catch {
        return null;
      }
    }
  }

  async save(state: GameState): Promise<void> {
    try {
      await store.setItem(KEY, state);
    } catch (e) {
      console.error('Failed to save (IndexedDB):', e);
    }
    // Mirror to localStorage as a resilience backup.
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full / unavailable — ignore */
    }
  }

  async clear(): Promise<void> {
    await store.removeItem(KEY);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
}
