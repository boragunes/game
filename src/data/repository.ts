import type { GameState } from '@/types';

/**
 * Storage abstraction. The whole game persists a single GameState document.
 * LocalRepository (IndexedDB) powers the on-device build; SupabaseRepository
 * will implement the same interface for cloud sync (task 10) with no changes
 * to game logic or UI.
 */
export interface GameRepository {
  readonly mode: 'local' | 'cloud';
  load(): Promise<GameState | null>;
  save(state: GameState): Promise<void>;
  clear(): Promise<void>;
}
