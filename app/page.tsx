import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Group, Todo } from "@/lib/types";
import { HomeStreakChip } from "./_components/HomeStreakChip";
import { TodoListClient } from "./_components/TodoListClient";
import { createGroup, createTodo } from "./actions";

type Props = {
  searchParams: Promise<{ group?: string; edit?: string; welcome?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { group: groupQuery, edit, welcome } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: groupsData } = await supabase
    .from("groups")
    .select("*")
    .order("created_at", { ascending: true });
  const groups: Group[] = groupsData ?? [];

  let streakCheckList: string[] = [];
  if (user) {
    const { data } = await supabase
      .from("todo_checks")
      .select("checked_at")
      .eq("user_id", user.id)
      .order("checked_at", { ascending: false })
      .limit(60);
    streakCheckList = data?.map((r) => r.checked_at as string) ?? [];
  }

  const currentGroupId =
    groupQuery && groups.some((g) => g.id === groupQuery)
      ? groupQuery
      : groups[0]?.id;

  let todos: Todo[] = [];
  const checksByTodo: Record<
    string,
    { user_id: string; display_name: string | null }[]
  > = {};
  const myCheckedTodoIds: string[] = [];

  if (currentGroupId) {
    const { data: todosData } = await supabase
      .from("todos")
      .select("*")
      .eq("group_id", currentGroupId)
      .order("position", { ascending: true });
    todos = todosData ?? [];

    if (todos.length > 0) {
      const todoIds = todos.map((t) => t.id);
      const { data: checksData } = await supabase
        .from("todo_checks")
        .select("*")
        .in("todo_id", todoIds);
      const checks = checksData ?? [];

      const userIds = [...new Set(checks.map((c) => c.user_id))];
      const nameById: Record<string, string | null> = {};
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, display_name")
          .in("id", userIds);
        for (const p of profilesData ?? []) nameById[p.id] = p.display_name;
      }

      for (const c of checks) {
        const arr = (checksByTodo[c.todo_id] ??= []);
        arr.push({
          user_id: c.user_id,
          display_name: nameById[c.user_id] ?? null,
        });
        if (user && c.user_id === user.id) myCheckedTodoIds.push(c.todo_id);
      }
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Todos</h1>
        <nav className="flex items-center gap-2 text-sm">
          {user ? (
            <>
              <HomeStreakChip checkedAtList={streakCheckList} />
              <Link href="/profile" className="opacity-80 hover:opacity-100">
                Profile
              </Link>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="rounded-full bg-black px-3 py-1.5 text-white dark:bg-white dark:text-black"
            >
              Sign in
            </Link>
          )}
        </nav>
      </header>

      {welcome && (
        <div className="mt-4 rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">
          Welcome! Account created.
        </div>
      )}

      <section className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          {groups.map((g) => {
            const isActive = g.id === currentGroupId;
            return (
              <Link
                key={g.id}
                href={`/?group=${g.id}`}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  isActive
                    ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                    : "border-black/15 hover:border-black dark:border-white/20 dark:hover:border-white"
                }`}
              >
                {g.name}
              </Link>
            );
          })}

          {user && (
            <form action={createGroup}>
              <input
                type="text"
                name="name"
                placeholder="+ New group"
                required
                maxLength={60}
                className="rounded-full border border-black/15 bg-white px-3 py-1 text-sm placeholder:opacity-60 dark:border-white/20 dark:bg-white/5"
              />
            </form>
          )}
        </div>
      </section>

      {user && currentGroupId && (
        <form action={createTodo} className="mt-6 flex gap-2">
          <input type="hidden" name="group_id" value={currentGroupId} />
          <input
            type="text"
            name="title"
            placeholder="Add a todo and press Enter"
            required
            maxLength={280}
            className="flex-1 rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/20 dark:bg-white/5"
          />
          <button
            type="submit"
            className="rounded-lg bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
          >
            Add
          </button>
        </form>
      )}

      {currentGroupId ? (
        <TodoListClient
          key={currentGroupId}
          initialTodos={todos}
          initialCheckers={checksByTodo}
          initialMyCheckedIds={myCheckedTodoIds}
          groupId={currentGroupId}
          currentUserId={user?.id ?? null}
          editId={edit}
        />
      ) : (
        <div className="mt-10 rounded-lg border border-dashed border-black/15 px-4 py-10 text-center text-sm opacity-70 dark:border-white/15">
          No groups yet.{" "}
          {user ? "Create one above to get started." : "Sign in to create one."}
        </div>
      )}

      {user && (
        <p className="mt-8 text-center text-xs opacity-50">
          Tip: swipe right to set priority · swipe left to delete · drag the
          handle to reorder · ⌘Z / Ctrl+Z to undo
        </p>
      )}
    </main>
  );
}
