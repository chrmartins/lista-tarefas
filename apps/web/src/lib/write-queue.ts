import type { QueryClient } from '@tanstack/react-query';

/**
 * Fila de escritas do quadro: cada escrita só começa depois que a anterior terminou (com sucesso ou não),
 * então as respostas nunca chegam fora de ordem e uma falha não trava nem desfaz as outras.
 */
export class WriteQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private waiting = 0;
  /** Alguma escrita deste lote deixou o cache em dúvida (ex.: 404): o quadro é buscado de novo quando a fila esvazia. */
  needsRefetch = false;

  get idle(): boolean {
    return this.waiting === 0;
  }

  enqueue<T>(task: () => Promise<T>): Promise<T> {
    this.waiting += 1;
    const run = this.tail.then(task, task);
    const done = () => { this.waiting -= 1; };
    this.tail = run.then(done, done);
    return run;
  }
}

const queues = new WeakMap<QueryClient, WriteQueue>();

/** A fila do quadro (uma só por cliente de cache, compartilhada por todos que escrevem nele). */
export function writeQueueOf(client: QueryClient): WriteQueue {
  let queue = queues.get(client);
  if (!queue) {
    queue = new WriteQueue();
    queues.set(client, queue);
  }
  return queue;
}

const moves = new WeakMap<QueryClient, Map<number, number>>();

/** Por cartão, o número do último movimento pedido: a falha de um movimento velho não desfaz o que veio depois. */
export function latestMoves(client: QueryClient): Map<number, number> {
  let map = moves.get(client);
  if (!map) {
    map = new Map();
    moves.set(client, map);
  }
  return map;
}
