"use client";

import { ArrowLeft, Pause, Play, RotateCcw, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { logFocusSession, toggleCheckById } from "@/app/actions";
import { playSoftClick, playTing } from "@/app/_lib/sounds";
import type { Todo } from "@/lib/types";
import { Candle } from "./_Candle";

type Mode = "idle" | "running" | "paused" | "complete";

const PRESETS_MIN = [5, 15, 25, 45, 60];
const DEFAULT_MIN = 25;

type Props = {
  todo: Todo;
  isOwner: boolean;
  groupId: string | null;
  alreadyCheckedByMe: boolean;
};

export function FocusClient({
  todo,
  isOwner,
  groupId,
  alreadyCheckedByMe,
}: Props) {
  const [mode, setMode] = useState<Mode>("idle");
  const [durationSec, setDurationSec] = useState(DEFAULT_MIN * 60);
  const [remainingSec, setRemainingSec] = useState(DEFAULT_MIN * 60);
  const [customMin, setCustomMin] = useState("");
  const endsAtRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [marked, setMarked] = useState(alreadyCheckedByMe);
  const [marking, setMarking] = useState(false);

  function clearTick() {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }

  useEffect(() => () => clearTick(), []);

  function start() {
    if (durationSec <= 0) return;
    playSoftClick();
    endsAtRef.current = Date.now() + remainingSec * 1000;
    setMode("running");
    clearTick();
    tickRef.current = setInterval(() => {
      const left = Math.max(
        0,
        Math.round(((endsAtRef.current ?? 0) - Date.now()) / 1000),
      );
      setRemainingSec(left);
      if (left <= 0) {
        clearTick();
        setMode("complete");
        playTing();
        void logFocusSession({
          todoId: todo.id,
          durationSec: durationSec,
        });
      }
    }, 200);
  }

  function pause() {
    if (mode !== "running") return;
    playSoftClick();
    clearTick();
    setMode("paused");
  }

  function resume() {
    if (mode !== "paused") return;
    start();
  }

  function reset() {
    playSoftClick();
    clearTick();
    setMode("idle");
    setRemainingSec(durationSec);
  }

  function pickDuration(minutes: number) {
    if (minutes <= 0) return;
    playSoftClick();
    clearTick();
    const sec = Math.round(minutes * 60);
    setDurationSec(sec);
    setRemainingSec(sec);
    setMode("idle");
  }

  function onCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(customMin);
    if (!Number.isFinite(n) || n <= 0 || n > 600) return;
    pickDuration(n);
    setCustomMin("");
  }

  async function handleMarkDone() {
    if (marked || marking) return;
    setMarking(true);
    try {
      await toggleCheckById(todo.id);
      setMarked(true);
      toast.success("Marked done");
    } catch (err) {
      toast.error(`Couldn't mark done: ${(err as Error).message}`);
    } finally {
      setMarking(false);
    }
  }

  const ratio =
    durationSec === 0 ? 0 : 1 - Math.max(0, remainingSec) / durationSec;
  const flameOn = mode === "running";
  const back = groupId ? `/?group=${groupId}` : "/";

  const mins = Math.floor(Math.max(0, remainingSec) / 60);
  const secs = Math.max(0, remainingSec) % 60;
  const display = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="flex min-h-screen w-full flex-col items-center px-4 py-6">
      <div className="flex w-full max-w-md items-center justify-between">
        <Link
          href={back}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-sm opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <span className="text-xs uppercase tracking-wider opacity-60">
          Focus
        </span>
        <span className="w-12" />
      </div>

      <div className="mt-2 w-full max-w-md text-center">
        <h1 className="break-words text-xl font-semibold">{todo.title}</h1>
        {todo.deadline && (
          <p className="mt-1 text-xs opacity-70">
            due{" "}
            {new Date(todo.deadline).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </p>
        )}
      </div>

      <div className="mt-4 grid place-items-center">
        <Candle ratio={ratio} flameOn={flameOn} />
      </div>

      <div
        className="mt-2 font-mono text-5xl tabular-nums tracking-wider"
        aria-live="polite"
      >
        {display}
      </div>

      <div className="mt-6 flex items-center gap-3">
        {mode === "running" ? (
          <button
            type="button"
            onClick={pause}
            className="flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm text-white dark:bg-white dark:text-black"
          >
            <Pause className="h-4 w-4" />
            Pause
          </button>
        ) : mode === "complete" ? (
          isOwner && !marked ? (
            <button
              type="button"
              onClick={handleMarkDone}
              disabled={marking}
              className="flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {marking ? "Marking…" : "Mark done"}
            </button>
          ) : (
            <span className="text-sm opacity-70">
              {marked ? "Done ✓" : "Session complete"}
            </span>
          )
        ) : (
          <button
            type="button"
            onClick={mode === "paused" ? resume : start}
            className="flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm text-white dark:bg-white dark:text-black"
          >
            <Play className="h-4 w-4" />
            {mode === "paused" ? "Resume" : "Start"}
          </button>
        )}

        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 text-sm transition hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {PRESETS_MIN.map((m) => {
          const active = durationSec === m * 60;
          return (
            <button
              key={m}
              type="button"
              onClick={() => pickDuration(m)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                active
                  ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                  : "border-black/15 hover:border-black dark:border-white/20 dark:hover:border-white"
              }`}
            >
              {m}m
            </button>
          );
        })}

        <form onSubmit={onCustomSubmit} className="flex items-center gap-1">
          <input
            type="number"
            min={1}
            max={600}
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            placeholder="custom"
            className="w-20 rounded-full border border-black/15 bg-white px-3 py-1 text-sm placeholder:opacity-60 dark:border-white/20 dark:bg-white/5"
          />
          <button
            type="submit"
            className="rounded-full border border-black/15 px-3 py-1 text-sm hover:border-black dark:border-white/20 dark:hover:border-white"
          >
            Set
          </button>
        </form>
      </div>

      <p className="mt-6 max-w-md text-center text-xs opacity-50">
        The candle melts as you focus. When it&apos;s gone, you&apos;re done.
      </p>
    </div>
  );
}
