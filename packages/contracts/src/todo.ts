export interface Todo {
  id: number;
  title: string;
  done: boolean;
  /** Data de criação em ISO 8601. */
  createdAt: string;
}

export interface CreateTodoInput {
  title: string;
}

export interface UpdateTodoInput {
  done: boolean;
}
