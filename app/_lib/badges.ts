export type BadgeMetric = "tasks" | "streak" | "focus";

export type Badge = {
  id: string;
  label: string;
  emoji: string;
  threshold: number;
  metric: BadgeMetric;
};

export const BADGES: Badge[] = [
  {
    id: "tasks_1",
    label: "First task done",
    emoji: "✅",
    threshold: 1,
    metric: "tasks",
  },
  {
    id: "tasks_10",
    label: "10 tasks done",
    emoji: "⭐",
    threshold: 10,
    metric: "tasks",
  },
  {
    id: "tasks_50",
    label: "50 tasks done",
    emoji: "🌟",
    threshold: 50,
    metric: "tasks",
  },
  {
    id: "tasks_250",
    label: "250 tasks done",
    emoji: "🏆",
    threshold: 250,
    metric: "tasks",
  },
  {
    id: "streak_3",
    label: "3-day streak",
    emoji: "🔥",
    threshold: 3,
    metric: "streak",
  },
  {
    id: "streak_7",
    label: "7-day streak",
    emoji: "🔥",
    threshold: 7,
    metric: "streak",
  },
  {
    id: "streak_30",
    label: "30-day streak",
    emoji: "🔥",
    threshold: 30,
    metric: "streak",
  },
  {
    id: "streak_100",
    label: "100-day streak",
    emoji: "💎",
    threshold: 100,
    metric: "streak",
  },
  {
    id: "focus_1",
    label: "First focus session",
    emoji: "🎯",
    threshold: 1,
    metric: "focus",
  },
  {
    id: "focus_10",
    label: "10 focus sessions",
    emoji: "🎯",
    threshold: 10,
    metric: "focus",
  },
  {
    id: "focus_50",
    label: "50 focus sessions",
    emoji: "🎯",
    threshold: 50,
    metric: "focus",
  },
];

export type Counts = {
  tasks: number;
  streak: number;
  focus: number;
};

export function isEarned(badge: Badge, counts: Counts): boolean {
  return counts[badge.metric] >= badge.threshold;
}

// Local-date key (YYYY-MM-DD) for a Date in the user's local timezone.
function toLocalKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Compute the consecutive-day streak from a list of ISO timestamps,
 * using the caller's local timezone to bucket days.
 *
 * Streak is alive if the most recent activity is today OR yesterday;
 * otherwise it's 0.
 */
export function computeStreak(checkedAtIsoList: string[]): number {
  if (checkedAtIsoList.length === 0) return 0;

  const days = new Set<string>();
  for (const iso of checkedAtIsoList) {
    days.add(toLocalKey(new Date(iso)));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const cursor = new Date(today);
  if (!days.has(toLocalKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(toLocalKey(cursor))) return 0;
  }

  let count = 0;
  while (days.has(toLocalKey(cursor))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}
