import { describe, expect, it } from 'vitest';
import { comVolta, destinoSeguro } from './retorno';

describe('destino de volta', () => {
  it.each([
    ['https://exemplo.com/tarefas'],
    ['http://exemplo.com'],
    ['exemplo.com'],
    ['javascript:alert(1)'],
    ['//exemplo.com'],
    ['/\\exemplo.com'],
    ['\\\\exemplo.com'],
    ['/\t/exemplo.com'],
    ['/\n/exemplo.com'],
    ['/\r/exemplo.com'],
    ['/entrar'],
    ['/entrar?volta=/mural'],
    ['/cadastro'],
    ['/esqueci-senha'],
    ['/redefinir-senha'],
    ['/cadastro/'],
    ['/entrar#x'],
    ['/mural/../entrar'],
    [''],
    [null],
    [undefined],
  ])('CA-3: recusa %j e vai para /tarefas', (volta) => {
    expect(destinoSeguro(volta)).toBe('/tarefas');
  });

  it.each(['/', '/tarefas', '/mural', '/kanban', '/kanban/12', '/tarefas?dia=2026-12-19', '/entrada'])(
    'CA-3: aceita o caminho interno %s',
    (volta) => {
      expect(destinoSeguro(volta)).toBe(volta);
    },
  );

  it('CA-2: o link entre entrar e cadastro leva o destino, e só o aceito', () => {
    expect(comVolta('/cadastro', '/kanban/2')).toBe('/cadastro?volta=%2Fkanban%2F2');
    expect(comVolta('/cadastro', '//exemplo.com')).toBe('/cadastro');
    expect(comVolta('/entrar', null)).toBe('/entrar');
  });
});
