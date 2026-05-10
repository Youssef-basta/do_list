import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Todo } from "@/lib/types";
import { FocusClient } from "./_FocusClient";

type Props = {
  params: Promise<{ todoId: string }>;
};

export default async function FocusPage({ params }: Props) {
  const { todoId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: todo } = await supabase
    .from("todos")
    .select("*")
    .eq("id", todoId)
    .maybeSingle<Todo>();

  if (!todo) notFound();

  let alreadyCheckedByMe = false;
  if (user) {
    const { data: existing } = await supabase
      .from("todo_checks")
      .select("todo_id")
      .eq("todo_id", todo.id)
      .eq("user_id", user.id)
      .maybeSingle();
    alreadyCheckedByMe = !!existing;
  }

  return (
    <main className="flex flex-1">
      <FocusClient
        todo={todo}
        isOwner={!!user && user.id === todo.owner_id}
        groupId={todo.group_id}
        alreadyCheckedByMe={alreadyCheckedByMe}
      />
    </main>
  );
}
