"use client";

import {
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "motion/react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toggleCheckById } from "@/app/actions";
import type { Priority, Todo } from "@/lib/types";
import { DeadlinePill } from "./DeadlinePill";

const SWIPE_THRESHOLD = 80;

const PRI_BG: Record<Priority, string> = {
  0: "rgba(120,120,120,0.9)",
  1: "rgb(220,38,38)",
  2: "rgb(234,88,12)",
  3: "rgb(202,138,4)",
};

const PRI_LABEL: Record<Priority, string> = {
  0: "No priority",
  1: "P1",
  2: "P2",
  3: "P3",
};

const PRI_BORDER: Record<Priority, string> = {
  0: "border-l-transparent",
  1: "border-l-red-500",
  2: "border-l-orange-500",
  3: "border-l-yellow-500",
};

function nextPriority(p: Priority): Priority {
  return ((p + 1) % 4) as Priority;
}

type CheckMeta = {
  user_id: string;
  display_name: string | null;
};

export type SwipeableTodoItemProps = {
  todo: Todo;
  isMine: boolean;
  isAuthed: boolean;
  myChecked: boolean;
  checkers: CheckMeta[];
  groupId: string;
  isExiting: boolean;
  dragDisabled?: boolean;
  onDeleteSwipe: (todo: Todo) => void;
  onPrioritySwipe: (todo: Todo, next: Priority) => void;
  onCheckToggle: (todoId: string, nextChecked: boolean) => void;
  onDeadlineChange: (todo: Todo, next: string | null) => void;
};

export function SwipeableTodoItem(props: SwipeableTodoItemProps) {
  const {
    todo,
    isMine,
    isAuthed,
    myChecked,
    checkers,
    groupId,
    isExiting,
    dragDisabled,
    onDeleteSwipe,
    onPrioritySwipe,
    onCheckToggle,
    onDeadlineChange,
  } = props;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: todo.id,
    disabled: !isMine || isExiting || dragDisabled,
  });

  const sortableStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : "auto",
  } as const;

  const x = useMotionValue(0);
  const bg = useTransform(x, (v) => {
    if (v < -10) return "rgb(220,38,38)";
    if (v > 10) return PRI_BG[nextPriority(todo.priority)];
    return "transparent";
  });
  const leftOpacity = useTransform(x, [-SWIPE_THRESHOLD, -10, 0], [1, 0.3, 0]);
  const rightOpacity = useTransform(x, [0, 10, SWIPE_THRESHOLD], [0, 0.3, 1]);

  const [pendingChecked, setPendingChecked] = useState<boolean | null>(null);
  const checkedDisplay = pendingChecked ?? myChecked;

  function handleDragEnd(_e: unknown, info: PanInfo) {
    if (!isMine) {
      x.set(0);
      return;
    }
    if (info.offset.x < -SWIPE_THRESHOLD) {
      onDeleteSwipe(todo);
    } else if (info.offset.x > SWIPE_THRESHOLD) {
      onPrioritySwipe(todo, nextPriority(todo.priority));
      x.set(0);
    } else {
      x.set(0);
    }
  }

  async function handleCheckClick() {
    if (!isAuthed) return;
    const next = !checkedDisplay;
    setPendingChecked(next);
    onCheckToggle(todo.id, next);
    try {
      await toggleCheckById(todo.id);
    } finally {
      setPendingChecked(null);
    }
  }

  return (
    <motion.li
      ref={setNodeRef}
      style={sortableStyle}
      layout
      animate={{
        opacity: isExiting ? 0 : 1,
        x: isExiting ? -320 : 0,
        scale: isExiting ? 0.95 : 1,
      }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="relative"
    >
      <motion.div
        style={{ background: bg }}
        className="pointer-events-none absolute inset-0 flex items-center justify-between rounded-xl px-4"
        aria-hidden
      >
        <motion.span
          style={{ opacity: leftOpacity }}
          className="flex items-center gap-1 text-xs font-medium text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </motion.span>
        <motion.span
          style={{ opacity: rightOpacity }}
          className="text-xs font-semibold text-white"
        >
          → {PRI_LABEL[nextPriority(todo.priority)]}
        </motion.span>
      </motion.div>

      <motion.div
        drag={isMine && !isExiting ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.35}
        style={{ x }}
        onDragEnd={handleDragEnd}
        whileDrag={{ cursor: "grabbing" }}
        className={`relative rounded-xl border border-l-4 border-black/10 bg-white p-3 backdrop-blur dark:border-white/10 dark:bg-zinc-900 ${PRI_BORDER[todo.priority]}`}
      >
        <div className="flex items-start gap-2">
          {isMine ? (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label="Drag to reorder"
              className="mt-0.5 cursor-grab touch-none rounded-md p-1 text-zinc-400 hover:bg-black/5 hover:text-zinc-700 active:cursor-grabbing dark:hover:bg-white/5 dark:hover:text-zinc-200"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          ) : (
            <span className="mt-0.5 w-6" aria-hidden />
          )}

          <button
            type="button"
            disabled={!isAuthed}
            onClick={handleCheckClick}
            aria-label={checkedDisplay ? "Uncheck" : "Check"}
            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
              checkedDisplay
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-black/30 dark:border-white/30"
            } ${!isAuthed ? "opacity-40" : ""}`}
          >
            {checkedDisplay && (
              <svg
                viewBox="0 0 20 20"
                className="h-3 w-3"
                fill="currentColor"
                aria-hidden
              >
                <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7 7a1 1 0 0 1-1.4 0l-3-3a1 1 0 1 1 1.4-1.4L9 11.6l6.3-6.3a1 1 0 0 1 1.4 0Z" />
              </svg>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {todo.priority > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white ${
                    todo.priority === 1
                      ? "bg-red-500"
                      : todo.priority === 2
                        ? "bg-orange-500"
                        : "bg-yellow-500"
                  }`}
                >
                  {PRI_LABEL[todo.priority]}
                </span>
              )}
              <p
                className={`break-words text-sm ${
                  checkedDisplay ? "line-through opacity-60" : ""
                }`}
              >
                {todo.title}
              </p>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <DeadlinePill
                deadline={todo.deadline}
                isMine={isMine}
                onSave={(v) => onDeadlineChange(todo, v)}
              />
            </div>

            {isMine ? (
              <details className="mt-1">
                <summary className="cursor-pointer list-none text-xs opacity-70 hover:opacity-100">
                  {checkers.length === 0
                    ? "Nobody checked yet"
                    : `${checkers.length} ${
                        checkers.length === 1 ? "person" : "people"
                      } checked ▾`}
                </summary>
                {checkers.length > 0 && (
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {checkers.map((c) => (
                      <li
                        key={c.user_id}
                        className="rounded-full bg-black/5 px-2 py-0.5 text-xs dark:bg-white/10"
                      >
                        {c.display_name ?? "Anonymous"}
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            ) : checkers.length > 0 ? (
              <p className="mt-1 text-xs opacity-60">
                {checkers.length} checked
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <Link
              href={`/focus/${todo.id}`}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="Focus on this task"
              className="grid h-7 w-7 place-items-center rounded-md text-zinc-500 hover:bg-black/5 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            >
              <Play className="h-3.5 w-3.5" />
            </Link>
            {isMine && (
              <Link
                href={`/?group=${groupId}&edit=${todo.id}`}
                onPointerDown={(e) => e.stopPropagation()}
                className="rounded-md px-2 py-1 text-xs opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
              >
                Edit
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </motion.li>
  );
}
