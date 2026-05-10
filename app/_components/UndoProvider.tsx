"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { toast } from "sonner";

type Undoable = {
  label: string;
  undo: () => Promise<void> | void;
  redo: () => Promise<void> | void;
};

type Ctx = {
  push: (a: Undoable) => void;
  triggerUndo: () => void;
  triggerRedo: () => void;
};

const UndoCtx = createContext<Ctx | null>(null);

export function useUndo() {
  const ctx = useContext(UndoCtx);
  if (!ctx) throw new Error("useUndo must be inside <UndoProvider>");
  return ctx;
}

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const undoStack = useRef<Undoable[]>([]);
  const redoStack = useRef<Undoable[]>([]);

  const triggerUndo = useCallback(async () => {
    const a = undoStack.current.pop();
    if (!a) return;
    redoStack.current.push(a);
    try {
      await a.undo();
      toast.success(`Undone: ${a.label}`);
    } catch (err) {
      toast.error(`Couldn't undo: ${(err as Error).message}`);
    }
  }, []);

  const triggerRedo = useCallback(async () => {
    const a = redoStack.current.pop();
    if (!a) return;
    undoStack.current.push(a);
    try {
      await a.redo();
      toast.success(`Redone: ${a.label}`);
    } catch (err) {
      toast.error(`Couldn't redo: ${(err as Error).message}`);
    }
  }, []);

  const push = useCallback(
    (a: Undoable) => {
      undoStack.current.push(a);
      redoStack.current.length = 0;
      toast(a.label, {
        action: {
          label: "Undo",
          onClick: () => {
            void triggerUndo();
          },
        },
        duration: 5000,
      });
    },
    [triggerUndo],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      if (e.key.toLowerCase() !== "z") return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      if (e.shiftKey) {
        void triggerRedo();
      } else {
        void triggerUndo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerUndo, triggerRedo]);

  return (
    <UndoCtx.Provider value={{ push, triggerUndo, triggerRedo }}>
      {children}
    </UndoCtx.Provider>
  );
}
