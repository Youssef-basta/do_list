export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
};

export type Group = {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
};

export type Priority = 0 | 1 | 2 | 3;

export type Todo = {
  id: string;
  group_id: string;
  owner_id: string;
  title: string;
  position: number;
  priority: Priority;
  deadline: string | null;
  created_at: string;
  updated_at: string;
};

export type TodoCheck = {
  todo_id: string;
  user_id: string;
  checked_at: string;
};
