import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../(auth)/actions";
import { StreakBadges } from "./_StreakBadges";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [profileRes, checksRes, focusRes, checkDatesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("todo_checks")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("focus_sessions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("todo_checks")
      .select("checked_at")
      .eq("user_id", user.id)
      .order("checked_at", { ascending: false })
      .limit(500),
  ]);

  const profile = profileRes.data;
  const tasksCount = checksRes.count ?? 0;
  const focusCount = focusRes.count ?? 0;
  const checkedAtList: string[] =
    checkDatesRes.data?.map((r) => r.checked_at as string) ?? [];

  const initial = (profile?.display_name ?? user.email ?? "?")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <header className="mb-6 flex items-center justify-between">
        <Link href="/" className="text-sm opacity-70 hover:opacity-100">
          ← Back
        </Link>
        <h1 className="text-lg font-semibold">Profile</h1>
        <span className="w-12" />
      </header>

      <section className="rounded-2xl border border-black/10 bg-white/60 p-6 backdrop-blur dark:border-white/10 dark:bg-white/5">
        <div className="flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-black text-base font-medium text-white dark:bg-white dark:text-black">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {profile?.display_name ?? "You"}
            </p>
            <p className="truncate text-sm opacity-70">{user.email}</p>
          </div>
        </div>

        <form action={signOut} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-600 transition hover:bg-red-500/10"
          >
            Sign out
          </button>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider opacity-70">
          Stats
        </h2>
        <StreakBadges
          checkedAtList={checkedAtList}
          tasksCount={tasksCount}
          focusCount={focusCount}
        />
      </section>
    </main>
  );
}
