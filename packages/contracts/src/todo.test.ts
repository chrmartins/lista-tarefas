import { describe, expect, it } from 'vitest';
import { createTodoSchema, finalCreateTodoSchema, plannedDateSchema, todoPrioritySchema, updateTodoSchema } from './todo.js';

describe('esquemas de tarefas', () => {
  it('CA-1: valida datas de calendário e distingue criação transitória do contrato final', () => {
    for (const date of ['2024-02-29', '2026-12-31', '2000-02-29']) {
      expect(plannedDateSchema.safeParse(date).success).toBe(true);
      expect(finalCreateTodoSchema.parse({ title: 'A', plannedDate: date }).plannedDate).toBe(date);
    }
    for (const date of ['', '2026-2-01', '2026-01-1', '2026-02-29', '1900-02-29', '2026-04-31', '2026-13-01', '2026-01-01T00:00:00Z', null]) {
      expect(createTodoSchema.safeParse({ title: 'A', plannedDate: date }).success).toBe(false);
    }
    expect(createTodoSchema.safeParse({ title: 'A' }).success).toBe(false);
    expect(finalCreateTodoSchema.safeParse({ title: 'A' }).success).toBe(false);
  });

  it('CA-1: aceita somente prioridades válidas e uma única alteração', () => {
    for (const priority of ['alta', 'media', 'baixa']) {
      expect(todoPrioritySchema.safeParse(priority).success).toBe(true);
      expect(createTodoSchema.parse({ title: 'A', plannedDate: '2026-01-01', priority }).priority).toBe(priority);
      expect(updateTodoSchema.parse({ priority })).toEqual({ priority });
    }
    for (const priority of ['', 'média', 'ALTA', null, 1]) {
      expect(createTodoSchema.safeParse({ title: 'A', plannedDate: '2026-01-01', priority }).success).toBe(false);
      expect(updateTodoSchema.safeParse({ priority }).success).toBe(false);
    }
    for (const input of [{ done: true, priority: 'alta' }, { done: true, title: 'B' }, { priority: 'alta', extra: 1 }]) {
      expect(updateTodoSchema.safeParse(input).success).toBe(false);
    }
  });

  it('CA-1: aceita e apara títulos de 1 a 200 caracteres após trim', () => {
    expect(createTodoSchema.parse({ title: '  A  ', plannedDate: '2026-01-01' })).toEqual({ title: 'A', plannedDate: '2026-01-01' });
    expect(createTodoSchema.parse({ title: ` \t${'a'.repeat(200)} \n`, plannedDate: '2026-01-01' }).title).toBe('a'.repeat(200));
  });

  it.each([undefined, null, '', 1, [], {}, { title: '' }, { title: ' \t\n' }, { title: null },
    { title: 10 }, { title: ['a'] }, { title: ` ${'a'.repeat(201)} ` }])(
    'CA-1: rejeita corpo ou título inválido %j',
    (input) => {
      const withDate = typeof input === 'object' && input !== null && !Array.isArray(input)
        ? { ...input, plannedDate: '2026-01-01' }
        : input;
      expect(createTodoSchema.safeParse(withDate).success).toBe(false);
    },
  );

  it.each([true, false])('CA-1: aceita done booleano %s', (done) => {
    expect(updateTodoSchema.parse({ done })).toEqual({ done });
  });

  it.each([undefined, null, '', [], {}, { done: undefined }, { done: null }, { done: 0 },
    { done: 'true' }, { done: [] }])('CA-1: rejeita corpo ou done inválido %j', (input) => {
    expect(updateTodoSchema.safeParse(input).success).toBe(false);
  });
});
