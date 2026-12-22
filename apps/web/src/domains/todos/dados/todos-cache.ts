import type { QueryClient } from '@tanstack/react-query';
import type { Todo } from '@lista-tarefas/contracts';

export type TodoRange = { start: string; end: string };

export type Session = { created: boolean; updated: Map<number, Todo>; unqueried: Map<number, Todo>; moved: Set<number>; deleted: Set<number> };

/** Uma só instância por módulo: todas as sessões de um `QueryClient` vivem aqui. */
const sessions = new WeakMap<QueryClient, Map<string, Session>>();

export function getSession(client: QueryClient, date: string): Session {
  let dates = sessions.get(client);
  if (!dates) {
    dates = new Map();
    sessions.set(client, dates);
  }
  let session = dates.get(date);
  if (!session) {
    session = { created: false, updated: new Map(), unqueried: new Map(), moved: new Set(), deleted: new Set() };
    dates.set(date, session);
  }
  return session;
}

/** Marca a tarefa excluída em todas as sessões e a tira dos caches. */
export function applyDelete(client: QueryClient, id: number) {
  // Sessões primeiro: o merge do cache consulta `deleted` ao publicar a lista nova.
  for (const other of sessions.get(client)?.values() ?? []) {
    other.deleted.add(id);
    other.updated.delete(id);
    other.unqueried.delete(id);
  }
  for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
    if (data?.some((todo) => todo.id === id)) client.setQueryData<Todo[]>(key, data.filter((todo) => todo.id !== id));
  }
}

/** `applyDelete` para várias tarefas de uma vez. */
export function applyDeleteMany(client: QueryClient, ids: number[]) {
  for (const id of ids) applyDelete(client, id);
}

/** Chave de cache de uma sessão (`__all__`, um dia ou `início:fim`). */
export function sessionQueryKey(name: string): readonly string[] {
  if (name === '__all__') return ['todos', 'all'];
  const [start, end = start] = name.split(':');
  return name.includes(':') ? ['todos', start, end] : ['todos', start];
}

/** Intervalo de datas que uma sessão de cache cobre; `null` para a lista completa. */
export function sessionBounds(key: string): [string, string] | null {
  if (key === '__all__' || !key) return null;
  const [start, end = start] = key.split(':');
  return [start, end];
}

/**
 * Devolve a tarefa restaurada aos caches cujo intervalo a contém (na ordem por id, onde ela estava)
 * e tira o id de `deleted` das sessões, para um GET em voo não a esconder.
 */
export function applyRestore(client: QueryClient, restored: Todo) {
  // Sessões primeiro: o merge do cache consulta `deleted` ao publicar a lista nova.
  for (const [name, session] of sessions.get(client) ?? []) {
    session.deleted.delete(restored.id);
    const bounds = sessionBounds(name);
    if (name && (!bounds || (bounds[0] <= restored.plannedDate && restored.plannedDate <= bounds[1]))) {
      const state = client.getQueryState<Todo[]>(sessionQueryKey(name));
      if (state?.status !== 'success' && state?.status !== 'error') session.unqueried.set(restored.id, restored);
    }
  }
  for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
    if (!data || data.some((todo) => todo.id === restored.id)) continue;
    const bounds: [string, string] | null = key[1] === 'all' ? null : key.length === 2 ? [String(key[1]), String(key[1])] : [String(key[1]), String(key[2])];
    if (bounds && (!bounds[0] || restored.plannedDate < bounds[0] || restored.plannedDate > bounds[1])) continue;
    const at = data.findIndex((todo) => todo.id > restored.id);
    client.setQueryData<Todo[]>(key, at === -1 ? [...data, restored] : [...data.slice(0, at), restored, ...data.slice(at)]);
  }
}

/**
 * Reflete a tarefa atualizada em todos os caches e sessões de intervalo: a que mudou de data sai
 * dos intervalos que já não a contêm e entra nos que passam a contê-la.
 */
export function applyToCaches(client: QueryClient, updated: Todo, moved: boolean) {
  const inside = (bounds: [string, string] | null) => !bounds || (bounds[0] <= updated.plannedDate && updated.plannedDate <= bounds[1]);
  // Sessões primeiro: o merge do cache consulta `moved` ao publicar a lista nova.
  if (moved) {
    for (const [name, session] of sessions.get(client) ?? []) {
      const bounds = sessionBounds(name);
      if (!bounds) continue;
      session.moved.add(updated.id);
      if (!inside(bounds)) {
        session.unqueried.delete(updated.id);
        continue;
      }
      const queryKey = bounds[0] === bounds[1] && !name.includes(':') ? ['todos', bounds[0]] : ['todos', bounds[0], bounds[1]];
      const state = client.getQueryState<Todo[]>(queryKey);
      session.updated.set(updated.id, updated);
      if (state?.status !== 'success' && state?.status !== 'error') session.unqueried.set(updated.id, updated);
    }
  }
  for (const [key, data] of client.getQueriesData<Todo[]>({ queryKey: ['todos'] })) {
    if (!data) continue;
    const bounds: [string, string] | null = key[1] === 'all' ? null : key.length === 2 ? [String(key[1]), String(key[1])] : [String(key[1]), String(key[2])];
    if (bounds && !bounds[0]) continue;
    const has = data.some((todo) => todo.id === updated.id);
    if (!moved) {
      if (has) client.setQueryData<Todo[]>(key, data.map((todo) => (todo.id === updated.id ? updated : todo)));
    } else if (has) {
      client.setQueryData<Todo[]>(key, inside(bounds) ? data.map((todo) => (todo.id === updated.id ? updated : todo)) : data.filter((todo) => todo.id !== updated.id));
    } else if (inside(bounds)) {
      client.setQueryData<Todo[]>(key, [...data, updated]);
    }
  }
}

/** Tarefa editada para outra data deixa de valer no intervalo antigo, mesmo que um GET em voo ainda a traga. */
export function stillInRange(bounds: [string, string] | null, session: Session) {
  return (todo: Todo) => !session.deleted.has(todo.id) && (!bounds || !session.moved.has(todo.id) || (bounds[0] <= todo.plannedDate && todo.plannedDate <= bounds[1]));
}

/** Mescla o que o GET trouxe com o que foi escrito enquanto ele estava em voo. */
export function mergeWithSession(session: Session, bounds: [string, string] | null) {
  return (oldData: unknown, newData: unknown) => {
    const current = (oldData ?? []) as Todo[];
    const incoming = newData as Todo[];
    const known = new Set(incoming.map((todo) => todo.id));
    const retained = [...current, ...session.unqueried.values()].filter((todo) => {
      if (known.has(todo.id)) return false;
      known.add(todo.id);
      return true;
    });
    return [...incoming, ...retained].map((todo) => session.updated.get(todo.id) ?? todo).filter(stillInRange(bounds, session));
  };
}
