import { describe, expect, it } from 'vitest';
import {
  MAX_DESCRIPTION_LENGTH, createTodoSchema, descriptionSchema, finalCreateTodoSchema, plannedDateSchema, todoPrioritySchema, updateTodoSchema,
  todoSearchQuerySchema, todoSearchResponseSchema,
} from './todo.js';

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

  it('CA-6: descriptionSchema apara, limita a 50.000 e transforma vazio em ausente', () => {
    expect(MAX_DESCRIPTION_LENGTH).toBe(50000);
    expect(descriptionSchema.parse('  texto  ')).toBe('texto');
    expect(descriptionSchema.parse(` ${'a'.repeat(50000)} `)).toHaveLength(50000);
    expect(descriptionSchema.safeParse('a'.repeat(50001)).success).toBe(false);
    for (const empty of ['', '   ', '\n\t']) expect(descriptionSchema.parse(empty)).toBeUndefined();
    for (const bad of [1, null, {}, [], true]) expect(descriptionSchema.safeParse(bad).success).toBe(false);
  });

  it('CA-6: criação aceita description opcional e recusa não texto ou 50.001', () => {
    const base = { title: 'A', plannedDate: '2026-01-01' };
    expect(createTodoSchema.parse({ ...base, description: ' x ' }).description).toBe('x');
    expect(createTodoSchema.parse({ ...base, description: '  ' }).description).toBeUndefined();
    expect(createTodoSchema.parse(base).description).toBeUndefined();
    for (const description of [1, null, {}, 'a'.repeat(50001)]) {
      expect(createTodoSchema.safeParse({ ...base, description }).success).toBe(false);
    }
  });

  it('CA-6: updateTodoSchema aceita qualquer combinação não vazia de campos de edição', () => {
    expect(updateTodoSchema.parse({ title: ' B ' })).toEqual({ title: 'B' });
    expect(updateTodoSchema.parse({ description: '   ' })).toEqual({ description: '' });
    expect(updateTodoSchema.parse({ description: 'a'.repeat(50000) })).toEqual({ description: 'a'.repeat(50000) });
    expect(updateTodoSchema.parse({ title: 'B', plannedDate: '2026-02-03', priority: 'alta', description: ' d ' }))
      .toEqual({ title: 'B', plannedDate: '2026-02-03', priority: 'alta', description: 'd' });
    expect(updateTodoSchema.parse({ plannedDate: '2026-02-03', priority: 'baixa' })).toEqual({ plannedDate: '2026-02-03', priority: 'baixa' });
  });

  it.each([
    {}, { title: '' }, { title: 'a'.repeat(201) }, { plannedDate: '2026-02-30' }, { priority: 'x' },
    { description: 'a'.repeat(50001) }, { description: 1 }, { description: null }, { extra: 1 },
    { title: 'B', extra: 1 }, { done: true, title: 'B' }, { done: true, description: 'x' },
    { title: 'B', priority: 'x' },
  ])('CA-6: updateTodoSchema recusa %j', (input) => {
    expect(updateTodoSchema.safeParse(input).success).toBe(false);
  });

  it('CA-10: título e descrição recusam o caractere NUL na criação e na edição', () => {
    const nul = 'a\u0000b';
    expect(createTodoSchema.safeParse({ title: nul, plannedDate: '2026-01-01' }).success).toBe(false);
    expect(createTodoSchema.safeParse({ title: 'A', plannedDate: '2026-01-01', description: nul }).success).toBe(false);
    expect(updateTodoSchema.safeParse({ title: nul }).success).toBe(false);
    expect(updateTodoSchema.safeParse({ description: nul }).success).toBe(false);
    expect(createTodoSchema.safeParse({ title: 'A', plannedDate: '2026-01-01', description: 'ok' }).success).toBe(true);
  });

  it('CA-7: todoSearchQuerySchema apara q, recusa inválidos e ignora chaves desconhecidas', () => {
    expect(todoSearchQuerySchema.parse({ q: '  ação  ', from: 'x' })).toEqual({ q: 'ação' });
    expect(todoSearchQuerySchema.parse({ q: 'a'.repeat(200), status: 'pendentes', priority: 'alta' }))
      .toEqual({ q: 'a'.repeat(200), status: 'pendentes', priority: 'alta' });
    for (const input of [
      {}, { q: '' }, { q: '   ' }, { q: 'a'.repeat(201) }, { q: 'a\u0000b' }, { q: ['a', 'b'] },
      { q: 'a', status: 'todas' }, { q: 'a', status: '' }, { q: 'a', priority: 'x' }, { q: 'a', priority: ['alta', 'baixa'] },
    ]) {
      expect(todoSearchQuerySchema.safeParse(input).success, JSON.stringify(input)).toBe(false);
    }
  });

  it('CA-7: todoSearchResponseSchema aceita { items, total } válido e recusa total ruim e item inválido', () => {
    const item = { id: 1, title: 'A', done: false, createdAt: '2026-01-01T00:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' };
    expect(todoSearchResponseSchema.safeParse({ items: [item], total: 1 }).success).toBe(true);
    expect(todoSearchResponseSchema.safeParse({ items: [], total: 0 }).success).toBe(true);
    expect(todoSearchResponseSchema.safeParse({ items: [], total: -1 }).success).toBe(false);
    expect(todoSearchResponseSchema.safeParse({ items: [], total: 1.5 }).success).toBe(false);
    expect(todoSearchResponseSchema.safeParse({ items: [{ id: 'x' }], total: 1 }).success).toBe(false);
  });
});
