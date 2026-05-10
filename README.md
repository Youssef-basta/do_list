# Todos

Shared todo lists with per-user check state, built on Next.js 16 + Supabase.

## Phase 1 features

- Email + password auth (sign in / sign up / sign out)
- Groups (categories) — anyone can read, owner can create
- Todos — owner edits/deletes, everyone reads
- Per-user check state (each user has their own checked/unchecked status per todo)
- Owner can expand a list of who has checked their todo
- Guest read-only view of all groups + todos
- Profile page with sign out

## Phase 2 features

- **Swipe right** on a todo to cycle priority (P1 → P2 → P3 → none)
- **Swipe left** on a todo to delete (smooth slide-off + snackbar with Undo)
- **Drag the grip handle** to reorder todos (mouse + touch)
- **Snackbar undo** for every reversible action (delete + priority change)
- **⌘Z / Ctrl+Z** to undo, **⌘⇧Z / Ctrl+Shift+Z** to redo — works globally

## Phase 3 features

- **Deadlines** — owner can set/clear a date per todo via an inline pill; overdue dates render in red
- **Sort** — Manual (drag order), Priority, Deadline, Title
- **Hide checked** filter at the top of the list
- Drag-to-reorder is automatically disabled when sort is not Manual
- Deadline changes are also undoable (snackbar + ⌘Z)

## Phase 4 features

- Click the **▶ Focus** icon on any todo → opens `/focus/[id]` with a candle timer
- Presets: 5/15/25/45/60 min, plus a custom field
- The candle wax melts down as time elapses; flame flickers, smoke wisps when extinguished
- A soft chime ("ting") plays when the session completes
- After the session, the owner can tap **Mark done** to check the todo

## Phase 5 features

- **Daily streak** — count of consecutive days you've checked at least one task (computed in your local timezone)
- **🔥 streak chip** in the home header (links to your profile when streak ≥ 1)
- **Profile stats** — streak / tasks done / focus sessions
- **Badge grid** on profile page with earned and locked badges (e.g. "10 tasks", "7-day streak", "10 focus sessions")
- Completed focus sessions are logged to `focus_sessions` (only when the timer finishes naturally)

## Phase 6 features

- **Google OAuth** — "Continue with Google" on sign-in and sign-up pages
- **Email magic link** — passwordless sign-in via a one-time email link (`/sign-in?method=magic`)
- **Auth callback route** at `/auth/callback` exchanges the OAuth code (and email confirm tokens) for a Supabase session

### Enable Google OAuth in Supabase

1. **Google Cloud Console** → APIs & Services → Credentials → Create OAuth 2.0 client ID (type: Web application).
2. Add **Authorized redirect URIs**:
   - `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.
4. **Supabase Studio** → Authentication → Providers → Google → toggle on, paste the client ID + secret, save.
5. Add your local dev URL `http://localhost:3000` to **Authentication → URL Configuration → Site URL** (or to **Additional Redirect URLs**) so the post-OAuth redirect lands back on your app.

### Enable email magic link

By default Supabase's Email provider supports magic link out of the box. Just confirm:
- **Authentication → Providers → Email** is enabled.
- **Authentication → URL Configuration → Site URL** matches your dev URL (so the email link redirects correctly).

## Setup (one-time)

### 1. Create a Supabase project

Go to https://supabase.com/dashboard and create a new project.

### 2. Apply the schema

Open the **SQL Editor** in Supabase Studio and run, in order:

1. `supabase/schema.sql` — base tables, RLS policies, signup trigger.
2. `supabase/migrations/0002_priority.sql` — adds the `priority` column for swipe-to-prioritize.
3. `supabase/migrations/0003_deadline.sql` — adds the `deadline` column.
4. `supabase/migrations/0004_focus_sessions.sql` — focus session log for streaks/badges.

(If you're starting fresh, just run all four back-to-back.)

### 3. Add environment variables

Copy your project URL and anon key from **Project Settings → API**, then fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

### 4. Email confirmations (optional)

By default Supabase requires email confirmation for new signups. For local dev you can disable it under **Authentication → Providers → Email → Confirm email = off**, or just confirm via the link Supabase sends.

## Run

```bash
npm run dev
```

Open http://localhost:3000.

## Roadmap

- ✅ **Phase 1**: auth, groups, todos with RLS, per-user checks, profile, guest view
- ✅ **Phase 2**: swipe to prioritize / delete, drag-to-reorder, snackbar undo, ⌘Z / ⌘⇧Z
- ✅ **Phase 3**: deadlines, sort/filter, hide checked
- ✅ **Phase 4**: focus mode (timer + melting candle animation, completion sound)
- ✅ **Phase 5**: streaks + badges
- 🟡 **Phase 6**: Google OAuth ✅ · email magic link ✅ · **passkey/WebAuthn pending** (see notes)

Tell the assistant which phase to do next.
