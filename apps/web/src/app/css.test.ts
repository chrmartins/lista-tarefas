import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const appDir = __dirname;
const srcDir = join(appDir, '..');
const css = readFileSync(join(appDir, 'globals.css'), 'utf8');
const read = (relative: string) => readFileSync(join(srcDir, relative), 'utf8');

/** Todo o código-fonte TSX do web, sem os testes: o que o navegador de fato monta. */
function tsxSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : tsxSources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx') ? [readFileSync(path, 'utf8')] : [];
  });
}

/** Hex soltos (fora de `:root` e de comentários) em `globals.css` na base (`f5d189e`). */
const BASE_LOOSE_HEX = 8;

/** Classes que existiam só no CSS (nenhum componente as usa): saíram com a limpeza. */
const REMOVED_CLASSES = ['todo-delete-button'];

/**
 * Seletores do arrasto que nunca podem sair: o DOM renderizado só tem esses atributos e classes
 * durante o gesto, então o teste confere o código-fonte. `css` é o texto no `globals.css`;
 * `code` é como o TS/TSX escreve o mesmo gancho (nem sempre é o texto do CSS).
 */
const DRAG_HOOKS: Array<{ css: string; file: string; code: string }> = [
  { css: 'body[data-todo-dragging', file: 'features/todos/use-todo-drag.ts', code: 'todoDragging' },
  { css: '.todo-item[data-draggable', file: 'features/todos/todo-item.tsx', code: 'data-draggable' },
  { css: '.todo-item[data-dragging', file: 'features/todos/todo-item.tsx', code: 'data-dragging' },
  { css: '.day-strip-day[data-drop-target', file: 'features/todos/day-strip.tsx', code: 'data-drop-target' },
  { css: '.day-strip-day[data-drop-over', file: 'features/todos/day-strip.tsx', code: 'data-drop-over' },
  { css: '.day-navigation .day-strip-day[data-drop-target', file: 'features/todos/day-strip.tsx', code: 'data-drop-target' },
  { css: '.day-navigation .day-strip-day[data-drop-over', file: 'features/todos/day-strip.tsx', code: 'data-drop-over' },
  { css: '.week-day[data-drop-target', file: 'features/todos/week-grid.tsx', code: 'data-drop-target' },
  { css: '.week-day[data-drop-over', file: 'features/todos/week-grid.tsx', code: 'data-drop-over' },
  { css: '.todo-drag-chip-body', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip-body' },
  { css: '.todo-drag-chip-title-row', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip-title-row' },
  { css: '.todo-drag-chip-high', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip-high' },
  { css: '.todo-drag-chip-title {', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip-title' },
  { css: '.todo-drag-chip-target', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip-target' },
  { css: '.todo-drag-chip[data-phase', file: 'features/todos/todo-drag-chip.tsx', code: 'data-phase' },
  { css: '.todo-drag-chip[data-has-target', file: 'features/todos/todo-drag-chip.tsx', code: 'data-has-target' },
  { css: '.todo-drag-chip {', file: 'features/todos/todo-drag-chip.tsx', code: 'todo-drag-chip' },
];

describe('globals.css depois da limpeza', () => {
  it('CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código', () => {
    const tsx = tsxSources(srcDir).join('\n');
    for (const name of REMOVED_CLASSES) {
      expect(css, `.${name} no CSS`).not.toMatch(new RegExp(`\\.${name}(?![\\w-])`));
      expect(tsx, `${name} no TSX`).not.toContain(name);
    }

    expect(css).toContain('@keyframes drag-chip-lift');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.day-strip-day\[data-drop-over\]/);
    for (const hook of DRAG_HOOKS) {
      expect(css, `${hook.css} em globals.css`).toContain(hook.css);
      expect(read(hook.file), `${hook.code} em ${hook.file}`).toContain(hook.code);
    }
  });

  it('CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600', () => {
    const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[^}]*\}/, '');
    const hex = semComentarios.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(hex.length).toBeLessThanOrEqual(BASE_LOOSE_HEX);

    const pesos = [...css.matchAll(/font-weight:\s*(\d+)/g)].map((match) => Number(match[1]));
    expect(pesos.filter((peso) => peso > 600)).toEqual([]);
  });
});
