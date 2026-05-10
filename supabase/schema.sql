-- ============================================================
-- Phase 1 schema for the todos app
-- Paste this into Supabase Studio > SQL Editor and run it.
-- ============================================================

-- profiles mirror of auth.users (display name etc.)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 280),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- per-user check state (each user can independently check a todo for themselves)
create table if not exists public.todo_checks (
  todo_id uuid not null references public.todos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  checked_at timestamptz not null default now(),
  primary key (todo_id, user_id)
);

create index if not exists todos_group_id_idx on public.todos(group_id);
create index if not exists todos_owner_id_idx on public.todos(owner_id);
create index if not exists todo_checks_user_id_idx on public.todo_checks(user_id);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.groups      enable row level security;
alter table public.todos       enable row level security;
alter table public.todo_checks enable row level security;

-- profiles: anyone can read (so guest can see who owns what); only the user can write their own
drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable"
  on public.profiles for select using (true);

drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self"
  on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self"
  on public.profiles for update using (auth.uid() = id);

-- groups: anyone (incl. guest/anon) can read; only authed can create; only owner can change/delete
drop policy if exists "groups readable" on public.groups;
create policy "groups readable"
  on public.groups for select using (true);

drop policy if exists "groups insert authed" on public.groups;
create policy "groups insert authed"
  on public.groups for insert with check (auth.uid() = owner_id);

drop policy if exists "groups update owner" on public.groups;
create policy "groups update owner"
  on public.groups for update using (auth.uid() = owner_id);

drop policy if exists "groups delete owner" on public.groups;
create policy "groups delete owner"
  on public.groups for delete using (auth.uid() = owner_id);

-- todos: anyone can read; only owner can insert/update/delete
drop policy if exists "todos readable" on public.todos;
create policy "todos readable"
  on public.todos for select using (true);

drop policy if exists "todos insert owner" on public.todos;
create policy "todos insert owner"
  on public.todos for insert with check (auth.uid() = owner_id);

drop policy if exists "todos update owner" on public.todos;
create policy "todos update owner"
  on public.todos for update using (auth.uid() = owner_id);

drop policy if exists "todos delete owner" on public.todos;
create policy "todos delete owner"
  on public.todos for delete using (auth.uid() = owner_id);

-- todo_checks: anyone can read (owner needs to see who checked their todo); user controls their own row
drop policy if exists "checks readable" on public.todo_checks;
create policy "checks readable"
  on public.todo_checks for select using (true);

drop policy if exists "checks insert self" on public.todo_checks;
create policy "checks insert self"
  on public.todo_checks for insert with check (auth.uid() = user_id);

drop policy if exists "checks delete self" on public.todo_checks;
create policy "checks delete self"
  on public.todo_checks for delete using (auth.uid() = user_id);

-- ============================================================
-- Auto-create profile on signup
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
