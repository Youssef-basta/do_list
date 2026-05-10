-- ============================================================
-- Phase 3: deadline column on todos
-- nullable timestamptz — null means "no deadline"
-- ============================================================

alter table public.todos
  add column if not exists deadline timestamptz;

create index if not exists todos_group_deadline_idx
  on public.todos(group_id, deadline asc nulls last);
