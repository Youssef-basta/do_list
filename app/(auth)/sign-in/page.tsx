import Link from "next/link";
import {
  signIn,
  signInWithGoogle,
  signInWithMagicLink,
} from "../actions";

type Props = {
  searchParams: Promise<{
    error?: string;
    info?: string;
    method?: string;
    next?: string;
  }>;
};

export default async function SignInPage({ searchParams }: Props) {
  const { error, info, method } = await searchParams;
  const isMagic = method === "magic";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-black/10 bg-white/60 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5">
        <h1 className="text-xl font-semibold">
          {isMagic ? "Sign in with email link" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm opacity-70">
          {isMagic
            ? "We'll email you a one-time sign-in link."
            : "Sign in to manage your todos."}
        </p>

        {!isMagic && (
          <>
            <form action={signInWithGoogle} className="mt-5">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 bg-white px-3 py-2 text-sm font-medium transition hover:bg-black/5 dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <GoogleIcon className="h-4 w-4" />
                Continue with Google
              </button>
            </form>

            <div className="mt-4 flex items-center gap-3 text-xs opacity-60">
              <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
              or
              <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
            </div>

            <form action={signIn} className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">Email</span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black dark:border-white/20 dark:bg-white/5 dark:focus:border-white"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block opacity-80">Password</span>
                <input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black dark:border-white/20 dark:bg-white/5 dark:focus:border-white"
                />
              </label>

              {error && (
                <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-black px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 dark:bg-white dark:text-black"
              >
                Sign in
              </button>
            </form>

            <p className="mt-3 text-center text-sm">
              <Link
                href="/sign-in?method=magic"
                className="opacity-70 underline hover:opacity-100"
              >
                Email me a sign-in link instead
              </Link>
            </p>
          </>
        )}

        {isMagic && (
          <>
            <form action={signInWithMagicLink} className="mt-5 space-y-3">
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">Email</span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black dark:border-white/20 dark:bg-white/5 dark:focus:border-white"
                />
              </label>

              {error && (
                <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}
              {info && (
                <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">
                  {info}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-black px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 dark:bg-white dark:text-black"
              >
                Send sign-in link
              </button>
            </form>

            <p className="mt-3 text-center text-sm">
              <Link
                href="/sign-in"
                className="opacity-70 underline hover:opacity-100"
              >
                ← Use password instead
              </Link>
            </p>
          </>
        )}

        <hr className="my-5 border-black/10 dark:border-white/10" />

        <p className="text-center text-sm opacity-70">
          New here?{" "}
          <Link href="/sign-up" className="underline">
            Create an account
          </Link>
        </p>
        <p className="mt-2 text-center text-xs opacity-60">
          <Link href="/" className="underline">
            Continue as guest
          </Link>
        </p>
      </div>
    </main>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.6 39.6 16.3 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C40.5 35.8 44 30.4 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
