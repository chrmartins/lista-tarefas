import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = __dirname;
const lines = (file: string) => readFileSync(join(dir, file), 'utf8').trimEnd().split('\n').length;
const sources = readdirSync(dir).filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));

/** Arquivos medidos no limite geral: tudo menos o painel, os detalhes, o hook de arrasto e `use-todos.ts`. */
const others = sources.filter((file) => !['todos-panel.tsx', 'todo-details.tsx', 'use-todo-drag.ts', 'use-todos.ts'].includes(file));

describe('estrutura de features/todos', () => {
  it('CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas', () => {
    expect(lines('todos-panel.tsx')).toBeLessThanOrEqual(300);
    expect(lines('todo-details.tsx')).toBeLessThanOrEqual(150);
    const tooLong = others.filter((file) => lines(file) > 250);
    expect(tooLong).toEqual([]);
  });

  it('CA-4: nenhum componente ou hook importa o painel, e a ficha usa o que o hook de arrasto exporta', () => {
    const importers = sources.filter((file) => file !== 'todos-panel.tsx'
      && /['"]\.\/todos-panel(\.js)?['"]/.test(readFileSync(join(dir, file), 'utf8')));
    expect(importers).toEqual([]);

    const drag = readFileSync(join(dir, 'use-todo-drag.ts'), 'utf8');
    for (const name of ['useTodoDrag', 'formatDropTargetLabel', 'isDragBlockedTarget']) {
      expect(drag).toMatch(new RegExp(`export function ${name}\\b`));
    }
    expect(readFileSync(join(dir, 'todo-drag-chip.tsx'), 'utf8')).toMatch(/formatDropTargetLabel[^;]*from '\.\/use-todo-drag'/);
  });
});
