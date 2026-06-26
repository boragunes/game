import type { GameRepository } from './repository';
import { LocalRepository } from './localRepository';
import { SupabaseRepository } from './supabaseRepository';
import { hasSupabaseEnv } from '@/lib/supabase';

let instance: GameRepository | null = null;

/**
 * Returns the active repository: Supabase (cloud sync) when configured via env,
 * otherwise on-device IndexedDB. Game logic & UI are identical for both.
 */
export function getRepository(): GameRepository {
  if (instance) return instance;
  instance = hasSupabaseEnv() ? new SupabaseRepository() : new LocalRepository();
  return instance;
}

export function isCloud(): boolean {
  return getRepository().mode === 'cloud';
}
