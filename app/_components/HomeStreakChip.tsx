"use client";

import { useMemo } from "react";
import Link from "next/link";
import { computeStreak } from "@/app/_lib/badges";

type Props = { checkedAtList: string[] };

export function HomeStreakChip({ checkedAtList }: Props) {
  const streak = useMemo(() => computeStreak(checkedAtList), [checkedAtList]);
  if (streak < 1) return null;
  return (
    <Link
      href="/profile"
      className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 transition hover:bg-amber-200 dark:bg-amber-300/10 dark:text-amber-200 dark:hover:bg-amber-300/20"
      aria-label={`${streak}-day streak`}
    >
      <span aria-hidden>🔥</span>
      <span className="tabular-nums">{streak}</span>
    </Link>
  );
}
