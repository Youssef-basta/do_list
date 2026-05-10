"use client";

import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  deleteTodoById,
  reorderTodos,
  restoreTodo,
  setDeadline,
  setPriority,
  updateTodoTitle,
} from "@/app/actions";
import type { Priority, Todo } from "@/lib/types";
import { SwipeableTodoItem } from "./SwipeableTodoItem";
import { useUndo } from "./UndoProvider";

type CheckerMeta = { user_id: string; display_name: string | null };

type SortKey = "manual" | "priority" | "deadline" | "title";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "priority", label: "Priority" },
  { value: "deadline", label: "Deadline" },
  { value: "title", label: "Title" },
];

type Props = {
  initialTodos: Todo[];
  initialCheckers: Record<string, CheckerMeta[]>;
  initialMyCheckedIds: string[];
  groupId: string;
  currentUserId: string | null;
  editId?: string;
};

export function TodoListClient({
  initialTodos,
  initialCheckers,
  initialMyCheckedIds,
  groupId,
  currentUserId,
  editId,
}: Props) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [checkers, setCheckers] =
    useState<Record<string, CheckerMeta[]>>(initialCheckers);
  const [myChecked, setMyChecked] = useState<Set<string>>(
    () => new Set(initialMyCheckedIds),
  );
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<SortKey>("manual");
  const [hideChecked, setHideChecked] = useState(false);

  const undo = useUndo();

  const visibleTodos = useMemo(() => {
    let result = hideChecked
      ? todos.filter((t) => !myChecked.has(t.id))
      : todos;
    if (sort === "priority") {
      result = [...result].sort((a, b) => {
        const ap = a.priority === 0 ? 99 : a.priority;
        const bp = b.priority === 0 ? 99 : b.priority;
        return ap - bp || a.position - b.position;
      });
    } else if (sort === "deadline") {
      result = [...result].sort((a, b) => {
        if (!a.deadline && !b.deadline) return a.position - b.position;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return (
          new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
        );
      });
    } else if (sort === "title") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    }
    return result;
  }, [todos, sort, hideChecked, myChecked]);

  const dragDisabled = sort !== "manual";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
  );

  async function handleDelete(todo: Todo) {
    const savedCheckers = checkers[todo.id] ?? [];
    const checkerIds = savedCheckers.map((c) => c.user_id);
    const myCheckEntry = currentUserId
      ? savedCheckers.find((c) => c.user_id === currentUserId)
      : undefined;
    const previousTodos = todos;

    setExitingIds((prev) => {
      const n = new Set(prev);
      n.add(todo.id);
      return n;
    });
    setTimeout(() => {
      setTodos((prev) => prev.filter((t) => t.id !== todo.id));
      setExitingIds((prev) => {
        const n = new Set(prev);
        n.delete(todo.id);
        return n;
      });
      setCheckers((prev) => {
        const n = { ...prev };
        delete n[todo.id];
        return n;
      });
      setMyChecked((prev) => {
        if (!prev.has(todo.id)) return prev;
        const n = new Set(prev);
        n.delete(todo.id);
        return n;
      });
    }, 250);

    try {
      await deleteTodoById(todo.id);
    } catch (err) {
      setTodos(previousTodos);
      setExitingIds((prev) => {
        const n = new Set(prev);
        n.delete(todo.id);
        return n;
      });
      throw err;
    }

    undo.push({
      label: `Deleted "${truncate(todo.title)}"`,
      undo: async () => {
        await restoreTodo({
          id: todo.id,
          group_id: todo.group_id,
          title: todo.title,
          position: todo.position,
          priority: todo.priority,
          deadline: todo.deadline,
          checker_ids: checkerIds,
        });
        setTodos((prev) => sortByPosition([...prev, todo]));
        setCheckers((prev) => ({
          ...prev,
          [todo.id]: myCheckEntry ? [myCheckEntry] : [],
        }));
        if (myCheckEntry) {
          setMyChecked((prev) => {
            const n = new Set(prev);
            n.add(todo.id);
            return n;
          });
        }
      },
      redo: async () => {
        await deleteTodoById(todo.id);
        setTodos((prev) => prev.filter((t) => t.id !== todo.id));
        setCheckers((prev) => {
          const n = { ...prev };
          delete n[todo.id];
          return n;
        });
        setMyChecked((prev) => {
          if (!prev.has(todo.id)) return prev;
          const n = new Set(prev);
          n.delete(todo.id);
          return n;
        });
      },
    });
  }

  async function handleDeadline(todo: Todo, next: string | null) {
    const prev = todo.deadline;
    if (prev === next) return;
    setTodos((curr) =>
      curr.map((t) => (t.id === todo.id ? { ...t, deadline: next } : t)),
    );
    try {
      await setDeadline(todo.id, next);
    } catch (err) {
      setTodos((curr) =>
        curr.map((t) => (t.id === todo.id ? { ...t, deadline: prev } : t)),
      );
      throw err;
    }
    const labelTo = next
      ? new Date(next).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        })
      : "no deadline";
    undo.push({
      label: `Set deadline: ${labelTo} on "${truncate(todo.title)}"`,
      undo: async () => {
        await setDeadline(todo.id, prev);
        setTodos((curr) =>
          curr.map((t) => (t.id === todo.id ? { ...t, deadline: prev } : t)),
        );
      },
      redo: async () => {
        await setDeadline(todo.id, next);
        setTodos((curr) =>
          curr.map((t) => (t.id === todo.id ? { ...t, deadline: next } : t)),
        );
      },
    });
  }

  async function handlePriority(todo: Todo, next: Priority) {
    const prev = todo.priority;
    setTodos((curr) =>
      curr.map((t) => (t.id === todo.id ? { ...t, priority: next } : t)),
    );
    try {
      await setPriority(todo.id, next);
    } catch (err) {
      setTodos((curr) =>
        curr.map((t) => (t.id === todo.id ? { ...t, priority: prev } : t)),
      );
      throw err;
    }
    const labelTo = next === 0 ? "No priority" : `P${next}`;
    undo.push({
      label: `Set ${labelTo} on "${truncate(todo.title)}"`,
      undo: async () => {
        await setPriority(todo.id, prev);
        setTodos((curr) =>
          curr.map((t) => (t.id === todo.id ? { ...t, priority: prev } : t)),
        );
      },
      redo: async () => {
        await setPriority(todo.id, next);
        setTodos((curr) =>
          curr.map((t) => (t.id === todo.id ? { ...t, priority: next } : t)),
        );
      },
    });
  }

  function handleCheckToggle(todoId: string, nextChecked: boolean) {
    if (!currentUserId) return;
    setMyChecked((prev) => {
      const n = new Set(prev);
      if (nextChecked) n.add(todoId);
      else n.delete(todoId);
      return n;
    });
    setCheckers((prev) => {
      const list = prev[todoId] ?? [];
      const without = list.filter((c) => c.user_id !== currentUserId);
      const nextList = nextChecked
        ? [...without, { user_id: currentUserId, display_name: null }]
        : without;
      return { ...prev, [todoId]: nextList };
    });
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = todos.findIndex((t) => t.id === active.id);
    const newIndex = todos.findIndex((t) => t.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const previous = todos;
    const reordered = arrayMove(todos, oldIndex, newIndex);
    setTodos(reordered);
    try {
      await reorderTodos(
        groupId,
        reordered.map((t) => t.id),
      );
    } catch (err) {
      setTodos(previous);
      throw err;
    }
  }

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="flex items-center gap-1.5">
          <span className="opacity-70">Sort:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/20 dark:bg-white/5"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={hideChecked}
            onChange={(e) => setHideChecked(e.target.checked)}
            className="h-4 w-4"
          />
          <span>Hide checked</span>
        </label>
      </div>

      {dragDisabled && (
        <p className="mb-2 text-[11px] opacity-60">
          Drag-to-reorder is disabled while a non-manual sort is active.
        </p>
      )}

    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={visibleTodos.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="space-y-2">
          {visibleTodos.length === 0 && (
            <li className="rounded-lg border border-dashed border-black/15 px-4 py-6 text-center text-sm opacity-70 dark:border-white/15">
              {todos.length === 0
                ? "No todos here yet."
                : hideChecked
                  ? "All caught up."
                  : "No todos match the filter."}
            </li>
          )}
          {visibleTodos.map((todo) => {
            const isMine =
              !!currentUserId && currentUserId === todo.owner_id;
            if (editId === todo.id && isMine) {
              return (
                <li
                  key={todo.id}
                  className="rounded-xl border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-zinc-900"
                >
                  <form action={updateTodoTitle} className="flex gap-2">
                    <input type="hidden" name="id" value={todo.id} />
                    <input
                      type="text"
                      name="title"
                      defaultValue={todo.title}
                      required
                      maxLength={280}
                      autoFocus
                      className="flex-1 rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/20 dark:bg-white/5"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-black px-3 py-1 text-xs text-white dark:bg-white dark:text-black"
                    >
                      Save
                    </button>
                    <Link
                      href={`/?group=${groupId}`}
                      className="grid place-items-center rounded-md border border-black/15 px-3 py-1 text-xs dark:border-white/20"
                    >
                      Cancel
                    </Link>
                  </form>
                </li>
              );
            }
            return (
              <SwipeableTodoItem
                key={todo.id}
                todo={todo}
                isMine={isMine}
                isAuthed={!!currentUserId}
                myChecked={myChecked.has(todo.id)}
                checkers={checkers[todo.id] ?? []}
                groupId={groupId}
                isExiting={exitingIds.has(todo.id)}
                dragDisabled={dragDisabled}
                onDeleteSwipe={handleDelete}
                onPrioritySwipe={handlePriority}
                onCheckToggle={handleCheckToggle}
                onDeadlineChange={handleDeadline}
              />
            );
          })}
        </ul>
      </SortableContext>
    </DndContext>
    </div>
  );
}

function sortByPosition(arr: Todo[]) {
  return [...arr].sort((a, b) => a.position - b.position);
}

function truncate(s: string, n = 32) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
