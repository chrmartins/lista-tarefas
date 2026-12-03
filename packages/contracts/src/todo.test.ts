import { describe, expect, it } from 'vitest';
import { createTodoSchema, updateTodoSchema } from './todo.js';

describe('esquemas de tarefas', () => {
  it('CA-1: aceita e apara títulos de 1 a 200 caracteres após trim', () => {
    expect(createTodoSchema.parse({ title: '  A  ' })).toEqual({ title: 'A' });
    expect(createTodoSchema.parse({ title: ` \t${'a'.repeat(200)} \n` }).title).toBe('a'.repeat(200));
  });

  it.each([undefined, null, '', 1, [], {}, { title: '' }, { title: ' \t\n' }, { title: null },
    { title: 10 }, { title: ['a'] }, { title: ` ${'a'.repeat(201)} ` }])(
    'CA-1: rejeita corpo ou título inválido %j',
    (input) => {
      expect(createTodoSchema.safeParse(input).success).toBe(false);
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
