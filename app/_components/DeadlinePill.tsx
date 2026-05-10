"use client";

import { CalendarDays, Check, X } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";

type Props = {
  deadline: string | null;
  isMine: boolean;
  onSave?: (value: string | null) => void;
};

function formatShort(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function toLocalDateInputValue(iso: string) {
  const d = new Date(iso);
  // local YYYY-MM-DD without UTC shift
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 10);
}

const subscribe = () => () => {};

export function DeadlinePill({ deadline, isMine, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Returns null during SSR + first hydration render, then Date.now() on client.
  // Avoids hydration mismatches when "overdue" styling differs between server/client.
  const mountedAt = useSyncExternalStore(
    subscribe,
    () => Date.now(),
    () => null,
  );

  const overdue =
    deadline !== null &&
    mountedAt !== null &&
    new Date(deadline).getTime() < mountedAt;

  if (!isMine) {
    if (!deadline) return null;
    return (
      <span
        className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
          overdue
            ? "bg-red-500/10 text-red-700 dark:text-red-300"
            : "bg-black/5 dark:bg-white/10"
        }`}
      >
        <CalendarDays className="h-3 w-3" aria-hidden />
        {formatShort(deadline)}
      </span>
    );
  }

  if (editing) {
    const inputValue = deadline ? toLocalDateInputValue(deadline) : "";
    const stop = (e: React.SyntheticEvent) => e.stopPropagation();
    function save() {
      const v = inputRef.current?.value;
      if (!v) {
        onSave?.(null);
      } else {
        onSave?.(new Date(`${v}T00:00:00`).toISOString());
      }
      setEditing(false);
    }
    return (
      <span
        className="flex shrink-0 items-center gap-1"
        onPointerDown={stop}
        onClick={stop}
      >
        <input
          ref={inputRef}
          type="date"
          defaultValue={inputValue}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setEditing(false);
            }
          }}
          className="rounded-md border border-black/15 bg-white px-1.5 py-0.5 text-[11px] dark:border-white/20 dark:bg-white/5"
        />
        <button
          type="button"
          onClick={save}
          aria-label="Save"
          className="rounded p-0.5 text-emerald-600 hover:bg-emerald-500/10"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        {deadline && (
          <button
            type="button"
            onClick={() => {
              onSave?.(null);
              setEditing(false);
            }}
            aria-label="Clear"
            className="rounded p-0.5 text-red-600 hover:bg-red-500/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditing(false)}
          aria-label="Cancel"
          className="rounded p-0.5 opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
        >
          <span className="text-[11px]">Cancel</span>
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => setEditing(true)}
      className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] transition ${
        deadline
          ? overdue
            ? "bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-300"
            : "bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20"
          : "border border-dashed border-black/20 opacity-60 hover:opacity-100 dark:border-white/20"
      }`}
    >
      <CalendarDays className="h-3 w-3" aria-hidden />
      {deadline ? formatShort(deadline) : "Add deadline"}
    </button>
  );
}
