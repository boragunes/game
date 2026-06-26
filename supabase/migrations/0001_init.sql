-- Realm of Resolve — database schema.
-- Run this in the Supabase SQL Editor (or via the Supabase CLI) once.
-- The whole game state is stored as a single JSONB document per user.

-- ============================ saves ============================
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists "saves_select_own" on public.saves;
drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;
drop policy if exists "saves_delete_own" on public.saves;

create policy "saves_select_own" on public.saves
  for select using (auth.uid() = user_id);
create policy "saves_insert_own" on public.saves
  for insert with check (auth.uid() = user_id);
create policy "saves_update_own" on public.saves
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "saves_delete_own" on public.saves
  for delete using (auth.uid() = user_id);

-- ===================== push_subscriptions ======================
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text,
  auth text,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "subs_select_own" on public.push_subscriptions;
drop policy if exists "subs_insert_own" on public.push_subscriptions;
drop policy if exists "subs_update_own" on public.push_subscriptions;
drop policy if exists "subs_delete_own" on public.push_subscriptions;

create policy "subs_select_own" on public.push_subscriptions
  for select using (auth.uid() = user_id);
create policy "subs_insert_own" on public.push_subscriptions
  for insert with check (auth.uid() = user_id);
create policy "subs_update_own" on public.push_subscriptions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "subs_delete_own" on public.push_subscriptions
  for delete using (auth.uid() = user_id);

-- Note: the daily reminder cron uses the service-role key, which bypasses RLS
-- and can read all subscriptions to send notifications.
