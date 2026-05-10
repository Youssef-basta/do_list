-- ============================================================
-- Phase 5: focus_sessions table for streak/badge tracking
-- ============================================================

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  todo_id uuid references public.todos(id) on delete set null,
  duration_sec int not null check (duration_sec > 0),
  completed_at timestamptz not null default now()
);

create index if not exists focus_sessions_user_completed_idx
  on public.focus_sessions(user_id, completed_at desc);

alter table public.focus_sessions enable row level security;

drop policy if exists "users see their own focus sessions" on public.focus_sessions;
create policy "users see their own focus sessions"
  on public.focus_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "users insert their own focus sessions" on public.focus_sessions;
create policy "users insert their own focus sessions"
  on public.focus_sessions for insert
  with check (auth.uid() = user_id);
