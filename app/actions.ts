"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");
  return { supabase, user };
}

export async function createGroup(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("groups")
    .insert({ name, owner_id: user.id })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/");
  redirect(`/?group=${data.id}`);
}

export async function createTodo(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const groupId = String(formData.get("group_id") ?? "");
  if (!title || !groupId) return;

  const { supabase, user } = await requireUser();

  const { data: maxRow } = await supabase
    .from("todos")
    .select("position")
    .eq("group_id", groupId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextPosition = (maxRow?.position ?? 0) + 1;

  const { error } = await supabase.from("todos").insert({
    group_id: groupId,
    owner_id: user.id,
    title,
    position: nextPosition,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function updateTodoTitle(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!id || !title) return;

  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("todos")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteTodo(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  return deleteTodoById(id);
}

export async function deleteTodoById(id: string) {
  if (!id) return;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("todos").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function toggleCheckById(todoId: string) {
  if (!todoId) return;
  const { supabase, user } = await requireUser();

  const { data: existing } = await supabase
    .from("todo_checks")
    .select("todo_id")
    .eq("todo_id", todoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("todo_checks")
      .delete()
      .eq("todo_id", todoId)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("todo_checks")
      .insert({ todo_id: todoId, user_id: user.id });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/");
}

export async function logFocusSession(input: {
  todoId: string | null;
  durationSec: number;
}) {
  if (!input.durationSec || input.durationSec <= 0) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return; // guests can focus, but no logging
  await supabase.from("focus_sessions").insert({
    user_id: user.id,
    todo_id: input.todoId,
    duration_sec: Math.round(input.durationSec),
  });
}

export async function setDeadline(todoId: string, deadline: string | null) {
  if (!todoId) return;

  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("todos")
    .update({ deadline, updated_at: new Date().toISOString() })
    .eq("id", todoId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function setPriority(todoId: string, priority: 0 | 1 | 2 | 3) {
  if (!todoId) return;
  if (![0, 1, 2, 3].includes(priority)) return;

  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("todos")
    .update({ priority, updated_at: new Date().toISOString() })
    .eq("id", todoId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function reorderTodos(groupId: string, orderedIds: string[]) {
  if (!groupId || orderedIds.length === 0) return;

  const { supabase } = await requireUser();

  // assign sequential positions; RLS lets only the owner update each row
  const updates = orderedIds.map((id, idx) =>
    supabase.from("todos").update({ position: idx + 1 }).eq("id", id),
  );
  await Promise.all(updates);
  revalidatePath("/");
}

export async function restoreTodo(input: {
  id: string;
  group_id: string;
  title: string;
  position: number;
  priority: 0 | 1 | 2 | 3;
  deadline: string | null;
  checker_ids: string[];
}) {
  const { supabase, user } = await requireUser();

  const { error: insertError } = await supabase.from("todos").insert({
    id: input.id,
    group_id: input.group_id,
    owner_id: user.id,
    title: input.title,
    position: input.position,
    priority: input.priority,
    deadline: input.deadline,
  });
  if (insertError) throw new Error(insertError.message);

  // re-create only the current user's check; other users' checks are theirs to set,
  // RLS prevents inserting checks on behalf of other users
  if (input.checker_ids.includes(user.id)) {
    await supabase
      .from("todo_checks")
      .insert({ todo_id: input.id, user_id: user.id });
  }

  revalidatePath("/");
}

export async function toggleCheck(formData: FormData) {
  const todoId = String(formData.get("todo_id") ?? "");
  if (!todoId) return;

  const { supabase, user } = await requireUser();

  const { data: existing } = await supabase
    .from("todo_checks")
    .select("todo_id")
    .eq("todo_id", todoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("todo_checks")
      .delete()
      .eq("todo_id", todoId)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("todo_checks")
      .insert({ todo_id: todoId, user_id: user.id });
    if (error) throw new Error(error.message);
  }

  revalidatePath("/");
}
