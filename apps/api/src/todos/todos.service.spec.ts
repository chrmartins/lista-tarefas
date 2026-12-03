import { BadRequestException } from '@nestjs/common';
import { INVALID_TITLE_MESSAGE, TodosService } from './todos.service.js';

describe('TodosService', () => {
  let service: TodosService;

  beforeEach(() => {
    service = new TodosService();
  });

  it('começa vazio', () => {
    expect(service.findAll()).toEqual([]);
  });

  it('cria com id incremental a partir de 1, title aparado, done false e createdAt em ISO', () => {
    const first = service.create({ title: '  A  ', plannedDate: '2026-01-01' });
    const second = service.create({ title: 'B', plannedDate: '2026-01-01' });

    expect(first).toEqual({ id: 1, title: 'A', done: false, createdAt: expect.any(String), plannedDate: '2026-01-01', priority: 'media' });
    expect(new Date(first.createdAt).toISOString()).toBe(first.createdAt);
    expect(second.id).toBe(2);
    expect(service.findAll().map((t) => t.title)).toEqual(['A', 'B']);
  });

  it('aceita 200 caracteres e rejeita 201, contando depois do trim', () => {
    expect(service.create({ title: ` ${'a'.repeat(200)} `, plannedDate: '2026-01-01' }).title).toHaveLength(200);
    expect(() => service.create({ title: 'a'.repeat(201) })).toThrow(BadRequestException);
  });

  it.each([undefined, null, {}, { title: null }, { title: 1 }, { title: ['a'] }, { title: '' }, { title: ' \t\n' }])(
    'rejeita %j com a mensagem do contrato e não consome o id',
    (input) => {
      expect(() => service.create(input)).toThrow(INVALID_TITLE_MESSAGE);

      expect(service.findAll()).toEqual([]);
      expect(service.create({ title: 'ok', plannedDate: '2026-01-01' }).id).toBe(1);
    },
  );

  it('findAll devolve uma cópia (alterar o retorno não muda o estado)', () => {
    service.create({ title: 'A', plannedDate: '2026-01-01' });
    service.findAll().pop();

    expect(service.findAll()).toHaveLength(1);
  });
});
