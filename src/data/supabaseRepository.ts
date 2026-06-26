import type { GameState } from '@/types';
import type { GameRepository } from './repository';
import { getSupabase } from '@/lib/supabase';

/**
 * Cloud repository: stores the whole GameState as one JSONB row per user in
 * the `saves` table (last-write-wins). Simple, robust, and synced across
 * devices. Falls back to local mirroring for offline resilience.
 */
export class SupabaseRepository implements GameRepository {
  readonly mode = 'cloud' as const;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private pending: GameState | null = null;

  private async userId(): Promise<string | null> {
    const supa = getSupabase();
    if (!supa) return null;
    const { data } = await supa.auth.getUser();
    return data.user?.id ?? null;
  }

  async load(): Promise<GameState | null> {
    const supa = getSupabase();
    if (!supa) return null;
    const uid = await this.userId();
    if (!uid) return null;
    const { data, error } = await supa.from('saves').select('data').eq('user_id', uid).maybeSingle();
    if (error || !data) return null;
    return data.data as GameState;
  }

  async save(state: GameState): Promise<void> {
    // Debounce frequent writes; keep a local mirror for resilience.
    this.pending = state;
    try {
      localStorage.setItem('rr-game-state', JSON.stringify(state));
    } catch {
      /* ignore */
    }
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.flush(), 800);
  }

  private async flush(): Promise<void> {
    const supa = getSupabase();
    const state = this.pending;
    if (!supa || !state) return;
    const uid = await this.userId();
    if (!uid) return;
    await supa.from('saves').upsert({ user_id: uid, data: state, updated_at: new Date().toISOString() });
  }

  async clear(): Promise<void> {
    const supa = getSupabase();
    if (!supa) return;
    const uid = await this.userId();
    if (!uid) return;
    await supa.from('saves').delete().eq('user_id', uid);
    try {
      localStorage.removeItem('rr-game-state');
    } catch {
      /* ignore */
    }
  }
}
