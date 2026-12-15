import { expect, it } from 'vitest';
import { WriteQueue } from './write-queue';

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

it('CA-6: cada escrita só começa depois que a anterior terminou, na ordem em que entrou', async () => {
  const queue = new WriteQueue();
  const started: string[] = [];
  const a = deferred();
  const b = deferred();
  const c = deferred();
  const first = queue.enqueue(() => { started.push('a'); return a.promise; });
  const second = queue.enqueue(() => { started.push('b'); return b.promise; });
  const third = queue.enqueue(() => { started.push('c'); return c.promise; });
  await Promise.resolve();
  expect(started).toEqual(['a']);
  // A resposta da segunda "chega" antes da primeira: nada muda, ela nem saiu ainda.
  b.resolve();
  c.resolve();
  await Promise.resolve();
  expect(started).toEqual(['a']);
  a.resolve();
  await Promise.all([first, second, third]);
  expect(started).toEqual(['a', 'b', 'c']);
  expect(queue.idle).toBe(true);
});

it('CA-7: a escrita que falha rejeita só a dela; a seguinte roda e passa', async () => {
  const queue = new WriteQueue();
  const a = deferred();
  const first = queue.enqueue(() => a.promise);
  const second = queue.enqueue(() => Promise.resolve('segunda'));
  const firstResult = first.then(() => 'ok', (error: unknown) => (error as Error).message);
  a.reject(new Error('primeira falhou'));
  expect(await firstResult).toBe('primeira falhou');
  expect(await second).toBe('segunda');
  expect(queue.idle).toBe(true);
});
