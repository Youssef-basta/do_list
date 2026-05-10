-- ============================================================
-- Phase 2: priority column on todos
-- 0 = none, 1 = P1 (highest), 2 = P2, 3 = P3
-- ============================================================

alter table public.todos
  add column if not exists priority smallint not null default 0
  check (priority between 0 and 3);

create index if not exists todos_group_priority_idx
  on public.todos(group_id, priority desc, position asc);
