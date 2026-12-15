import { describe, expect, it } from 'vitest';
import { createNoteSchema, moveNoteSchema, NOTE_COLORS, updateNoteSchema } from './note.js';

const base = { text: 'Recado', x: 0, y: 0 };

describe('esquemas de recado', () => {
  it('CA-3: texto aparado de até 280 caracteres no criar e no atualizar', () => {
    expect(createNoteSchema.parse({ ...base, text: '  Comprar pão  ' }).text).toBe('Comprar pão');
    expect(createNoteSchema.safeParse({ ...base, text: 'a'.repeat(280) }).success).toBe(true);
    expect(updateNoteSchema.parse({ text: ' oi ' })).toEqual({ text: 'oi' });
  });

  it('CA-3: texto vazio ou só com espaços é aceito e vira vazio no criar e no atualizar', () => {
    for (const text of ['', '   ']) {
      expect(createNoteSchema.parse({ ...base, text }).text, JSON.stringify(text)).toBe('');
      expect(updateNoteSchema.parse({ text }), JSON.stringify(text)).toEqual({ text: '' });
    }
  });

  it('CA-3: recusa texto com 281, com NUL, não texto ou ausente no criar', () => {
    for (const text of ['a'.repeat(281), 'a\u0000b', 5, null]) {
      expect(createNoteSchema.safeParse({ ...base, text }).success, JSON.stringify(text)).toBe(false);
      expect(updateNoteSchema.safeParse({ text }).success, JSON.stringify(text)).toBe(false);
    }
    expect(createNoteSchema.safeParse({ x: 0, y: 0 }).success).toBe(false);
  });

  it('CA-4: aceita só as cinco cores; amarelo e 14x14 são o padrão', () => {
    for (const color of NOTE_COLORS) expect(createNoteSchema.safeParse({ ...base, color }).success, color).toBe(true);
    expect(NOTE_COLORS).toEqual(['amarelo', 'rosa', 'menta', 'ceu', 'pessego']);
    expect(createNoteSchema.parse(base)).toMatchObject({ color: 'amarelo', width: 14, height: 14 });
    for (const color of ['azul', 'Amarelo', '', 1, null]) {
      expect(createNoteSchema.safeParse({ ...base, color }).success, JSON.stringify(color)).toBe(false);
      expect(updateNoteSchema.safeParse({ color }).success, JSON.stringify(color)).toBe(false);
    }
  });

  it('CA-4: largura, altura, x e y nas pontas passam e fora delas são recusados', () => {
    const limits: [string, number, number][] = [['width', 10, 28], ['height', 8, 24], ['x', 0, 100], ['y', 0, 1000]];
    for (const [field, min, max] of limits) {
      for (const value of [min, max, (min + max) / 2 + 0.5]) {
        expect(createNoteSchema.safeParse({ ...base, [field]: value }).success, `${field}=${value}`).toBe(true);
        expect(updateNoteSchema.safeParse({ [field]: value }).success, `${field}=${value}`).toBe(true);
      }
      for (const value of [min - 0.01, max + 0.01, String(min), null]) {
        expect(createNoteSchema.safeParse({ ...base, [field]: value }).success, `${field}=${JSON.stringify(value)}`).toBe(false);
        expect(updateNoteSchema.safeParse({ [field]: value }).success, `${field}=${JSON.stringify(value)}`).toBe(false);
      }
    }
    expect(createNoteSchema.safeParse({ text: 'a', y: 0 }).success, 'sem x').toBe(false);
    expect(createNoteSchema.safeParse({ text: 'a', x: 0 }).success, 'sem y').toBe(false);
  });

  it('CA-5: atualizar é parcial, aceita front: true e recusa corpo vazio, z, position, id, chave desconhecida e front falso', () => {
    expect(updateNoteSchema.parse({ front: true })).toEqual({ front: true });
    expect(updateNoteSchema.parse({ color: 'rosa', x: 3 })).toEqual({ color: 'rosa', x: 3 });
    for (const body of [{}, { z: 3 }, { position: 0 }, { id: 1 }, { text: 'a', z: 1 }, { text: 'a', outra: 1 }, { front: false }, null, 'x']) {
      expect(updateNoteSchema.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it('CA-6: posição do mover e do criar é inteiro não negativo', () => {
    expect(moveNoteSchema.safeParse({ position: 0 }).success).toBe(true);
    expect(createNoteSchema.parse({ ...base, position: 0 }).position).toBe(0);
    for (const position of [-1, 1.5, '1', null]) {
      expect(moveNoteSchema.safeParse({ position }).success, JSON.stringify(position)).toBe(false);
      expect(createNoteSchema.safeParse({ ...base, position }).success, JSON.stringify(position)).toBe(false);
    }
    expect(moveNoteSchema.safeParse({}).success).toBe(false);
  });
});
