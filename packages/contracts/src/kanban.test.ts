import { describe, expect, it } from 'vitest';
import { createCardSchema, createLaneSchema, createProjectSchema, renameProjectSchema, renameLaneSchema, moveLaneSchema, updateCardSchema } from './kanban.js';

describe('esquemas de raia', () => {
  it('CA-3: aceita nome de 1 a 50 caracteres e apara as pontas', () => {
    expect(createLaneSchema.parse({ name: '  Revisão  ' })).toEqual({ name: 'Revisão' });
    expect(createLaneSchema.safeParse({ name: 'a'.repeat(50) }).success).toBe(true);
    expect(renameLaneSchema.parse({ name: ' x ' })).toEqual({ name: 'x' });
  });

  it('CA-3: recusa nome vazio, só espaços, com 51 caracteres, não texto, com NUL ou ausente', () => {
    for (const body of [{ name: '' }, { name: '   ' }, { name: 'a'.repeat(51) }, { name: 5 }, { name: 'a\u0000b' }, {}, undefined]) {
      expect(createLaneSchema.safeParse(body).success, JSON.stringify(body)).toBe(false);
      expect(renameLaneSchema.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it('CA-7: position é inteiro não negativo', () => {
    expect(moveLaneSchema.safeParse({ position: 0 }).success).toBe(true);
    for (const position of [-1, 1.5, '1', null]) expect(moveLaneSchema.safeParse({ position }).success).toBe(false);
  });
});

describe('esquemas de cartão', () => {
  it('CA-2: título de 1 a 200 caracteres, aparado; recusa vazio, só espaços, 201, NUL e não texto', () => {
    expect(createCardSchema.parse({ title: '  Tarefa  ' })).toEqual({ title: 'Tarefa' });
    expect(createCardSchema.safeParse({ title: 'a'.repeat(200) }).success).toBe(true);
    for (const title of ['', '   ', 'a'.repeat(201), 'a\u0000b', 5, null, undefined]) {
      expect(createCardSchema.safeParse({ title }).success, JSON.stringify(title)).toBe(false);
      expect(updateCardSchema.safeParse({ title }).success, JSON.stringify(title)).toBe(false);
    }
  });

  it('CA-2: descrição opcional, aparada, até 50.000; vazia vira ausente; recusa 50.001, NUL e não texto', () => {
    expect(createCardSchema.parse({ title: 'x', description: '  texto ' })).toEqual({ title: 'x', description: 'texto' });
    expect(createCardSchema.parse({ title: 'x', description: '   ' })).toEqual({ title: 'x' });
    expect(createCardSchema.parse({ title: 'x' })).toEqual({ title: 'x' });
    expect(createCardSchema.safeParse({ title: 'x', description: 'a'.repeat(50000) }).success).toBe(true);
    for (const description of ['a'.repeat(50001), 'a\u0000b', 5, null]) {
      expect(createCardSchema.safeParse({ title: 'x', description }).success, JSON.stringify(description)).toBe(false);
      expect(updateCardSchema.safeParse({ description }).success, JSON.stringify(description)).toBe(false);
    }
  });

  it('CA-3: edição é parcial, aceita descrição vazia e recusa corpo vazio ou com chave de movimento', () => {
    expect(updateCardSchema.parse({ description: '' })).toEqual({ description: '' });
    expect(updateCardSchema.parse({ title: ' y ' })).toEqual({ title: 'y' });
    for (const body of [{}, { laneId: 1 }, { title: 'x', position: 0 }, { title: 'x', laneId: 2 }]) {
      expect(updateCardSchema.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });
});

describe('esquemas de projeto', () => {
  it('CA-3: nome de 1 a 50 caracteres, aparado; recusa vazio, só espaços, 51, NUL e não texto', () => {
    expect(createProjectSchema.parse({ name: '  Viagem  ' })).toEqual({ name: 'Viagem' });
    expect(renameProjectSchema.parse({ name: ' x ' })).toEqual({ name: 'x' });
    expect(createProjectSchema.safeParse({ name: 'a'.repeat(50) }).success).toBe(true);
    for (const name of ['', '   ', 'a'.repeat(51), 'a\u0000b', 5, undefined]) {
      expect(createProjectSchema.safeParse({ name }).success, JSON.stringify(name)).toBe(false);
      expect(renameProjectSchema.safeParse({ name }).success, JSON.stringify(name)).toBe(false);
    }
  });
});
