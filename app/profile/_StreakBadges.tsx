"use client";

import { useMemo } from "react";
import { BADGES, computeStreak, isEarned, type Counts } from "@/app/_lib/badges";

type Props = {
  checkedAtList: string[];
  tasksCount: number;
  focusCount: number;
};

export function StreakBadges({ checkedAtList, tasksCount, focusCount }: Props) {
  const streak = useMemo(() => computeStreak(checkedAtList), [checkedAtList]);
  const counts: Counts = { tasks: tasksCount, streak, focus: focusCount };

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat
          label="Streak"
          value={streak}
          unit={streak === 1 ? "day" : "days"}
          highlight={streak > 0}
          icon="🔥"
        />
        <Stat
          label="Tasks done"
          value={tasksCount}
          unit={tasksCount === 1 ? "" : ""}
          icon="✅"
        />
        <Stat
          label="Focus sessions"
          value={focusCount}
          unit=""
          icon="🎯"
        />
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider opacity-70">
        Badges
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BADGES.map((b) => {
          const earned = isEarned(b, counts);
          return (
            <li
              key={b.id}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                earned
                  ? "border-amber-400/60 bg-amber-50 dark:border-amber-300/30 dark:bg-amber-300/5"
                  : "border-black/10 opacity-50 dark:border-white/10"
              }`}
              title={earned ? "Earned" : "Locked"}
            >
              <span className={`text-xl ${earned ? "" : "grayscale"}`}>
                {b.emoji}
              </span>
              <span className="leading-tight">
                {b.label}
                {!earned && (
                  <span className="block text-[10px] opacity-60">
                    needs {b.threshold}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Stat({
  label,
  value,
  unit,
  highlight,
  icon,
}: {
  label: string;
  value: number;
  unit: string;
  highlight?: boolean;
  icon: string;
}) {
  return (
    <div
      className={`rounded-xl border p-3 text-center ${
        highlight
          ? "border-amber-400/60 bg-amber-50 dark:border-amber-300/30 dark:bg-amber-300/5"
          : "border-black/10 dark:border-white/10"
      }`}
    >
      <div className="text-xl">{icon}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-[11px] uppercase tracking-wider opacity-70">
        {label}
        {unit && ` (${unit})`}
      </div>
    </div>
  );
}
