import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const appDir = __dirname;
const srcDir = join(appDir, '..');
const globalCss = readFileSync(join(appDir, 'globals.css'), 'utf8');
const todosCss = readFileSync(join(srcDir, 'domains/todos/todos.css'), 'utf8');
const kanbanCss = readFileSync(join(srcDir, 'domains/kanban/kanban.css'), 'utf8');
const read = (relative: string) => readFileSync(join(srcDir, relative), 'utf8');

/** Todos os `.css` de uma pasta, em qualquer profundidade. */
function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

/** CSS dos componentes (`components/*.css`): `menu-button.css`, `estado-de-erro.css`. */
const componentsCss = cssFiles(join(srcDir, 'components')).map((file) => readFileSync(file, 'utf8')).join('\n');
/** Os arquivos juntos: o que as regras de limpeza (hex, peso) medem. */
const css = `${globalCss}\n${todosCss}\n${kanbanCss}\n${componentsCss}`;

/** Todo o código-fonte TSX do web, sem os testes: o que o navegador de fato monta. */
function tsxSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : tsxSources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx') ? [readFileSync(path, 'utf8')] : [];
  });
}

/** Hex soltos (fora de `:root` e de comentários) (somados `globals.css`, `todos.css` e `components/*.css`) na base (`f5d189e`). */
const BASE_LOOSE_HEX = 8;

/** Classes que existiam só no CSS (nenhum componente as usa): saíram com a limpeza. */
const REMOVED_CLASSES = ['todo-delete-button'];

/**
 * Seletores do arrasto que nunca podem sair: o DOM renderizado só tem esses atributos e classes
 * durante o gesto, então o teste confere o código-fonte. `css` é o texto no `todos.css`;
 * `code` é como o TS/TSX escreve o mesmo gancho (nem sempre é o texto do CSS).
 */
const DRAG_HOOKS: Array<{ css: string; file: string; code: string }> = [
  { css: 'body[data-todo-dragging', file: 'domains/todos/arrastar/use-todo-drag.ts', code: 'todoDragging' },
  { css: '.todo-item[data-draggable', file: 'domains/todos/tarefa/todo-item.tsx', code: 'data-draggable' },
  { css: '.todo-item[data-dragging', file: 'domains/todos/tarefa/todo-item.tsx', code: 'data-dragging' },
  { css: '.day-strip-day[data-drop-target', file: 'domains/todos/agenda/day-strip.tsx', code: 'data-drop-target' },
  { css: '.day-strip-day[data-drop-over', file: 'domains/todos/agenda/day-strip.tsx', code: 'data-drop-over' },
  { css: '.day-navigation .day-strip-day[data-drop-target', file: 'domains/todos/agenda/day-strip.tsx', code: 'data-drop-target' },
  { css: '.day-navigation .day-strip-day[data-drop-over', file: 'domains/todos/agenda/day-strip.tsx', code: 'data-drop-over' },
  { css: '.week-day[data-drop-target', file: 'domains/todos/agenda/week-grid.tsx', code: 'data-drop-target' },
  { css: '.week-day[data-drop-over', file: 'domains/todos/agenda/week-grid.tsx', code: 'data-drop-over' },
  { css: '.todo-drag-chip-body', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip-body' },
  { css: '.todo-drag-chip-title-row', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip-title-row' },
  { css: '.todo-drag-chip-high', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip-high' },
  { css: '.todo-drag-chip-title {', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip-title' },
  { css: '.todo-drag-chip-target', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip-target' },
  { css: '.todo-drag-chip[data-phase', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'data-phase' },
  { css: '.todo-drag-chip[data-has-target', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'data-has-target' },
  { css: '.todo-drag-chip {', file: 'domains/todos/arrastar/todo-drag-chip.tsx', code: 'todo-drag-chip' },
];

describe('CSS depois da limpeza (globals.css + todos.css + components/*.css)', () => {
  it('CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código', () => {
    const tsx = tsxSources(srcDir).join('\n');
    for (const name of REMOVED_CLASSES) {
      expect(css, `.${name} no CSS`).not.toMatch(new RegExp(`\\.${name}(?![\\w-])`));
      expect(tsx, `${name} no TSX`).not.toContain(name);
    }

    expect(todosCss).toContain('@keyframes drag-chip-lift');
    expect(todosCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.day-strip-day\[data-drop-over\]/);
    for (const hook of DRAG_HOOKS) {
      expect(todosCss, `${hook.css} em todos.css`).toContain(hook.css);
      expect(read(hook.file), `${hook.code} em ${hook.file}`).toContain(hook.code);
    }
  });

  it('CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600', () => {
    const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '')
      // Os blocos de tokens (o `:root` escuro e o `:root[data-theme="light"]` claro) são onde os hex moram.
      .replace(/:root(\[data-theme="\w+"\])?\s*\{[^}]*\}/g, '');
    const hex = semComentarios.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(hex.length).toBeLessThanOrEqual(BASE_LOOSE_HEX);

    const pesos = [...css.matchAll(/font-weight:\s*(\d+)/g)].map((match) => Number(match[1]));
    expect(pesos.filter((peso) => peso > 600)).toEqual([]);
  });

  it('CA-5: globals.css não tem seletor de tarefa e o layout importa globals.css antes de providers', () => {
    const semComentarios = globalCss.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(semComentarios).not.toMatch(/\.(todo|day-|week-|month-|agenda|menu|search|notice|filter)[\w-]*/);

    const layout = readFileSync(join(appDir, 'layout.tsx'), 'utf8');
    const imports = [...layout.matchAll(/^import .*?['"](.+?)['"];?$/gm)].map((match) => match[1]);
    const globals = imports.indexOf('./globals.css');
    expect(globals).toBeGreaterThan(-1);
    expect(imports.indexOf('./providers')).toBeGreaterThan(globals);
    expect(imports.filter((path) => path.includes('domains/') || (path.endsWith('.css') && path !== './globals.css'))).toEqual([]);
  });

  it('CA-7: todo CSS de domínio começa com @reference "tailwindcss/theme.css";', () => {
    const domainsDir = join(srcDir, 'domains');
    const files = readdirSync(domainsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => readdirSync(join(domainsDir, entry.name)).filter((name) => name.endsWith('.css')).map((name) => join(entry.name, name)));
    expect(files).toContain(join('todos', 'todos.css'));
    for (const file of files) {
      expect(readFileSync(join(domainsDir, file), 'utf8'), file).toMatch(/^@reference "tailwindcss\/theme\.css";\n/);
    }
  });

  it('CA-4: todo CSS de components/ começa com @reference "tailwindcss/theme.css";', () => {
    const files = cssFiles(join(srcDir, 'components'));
    expect(files.map((file) => relative(srcDir, file))).toContain(join('components', 'menu-button.css'));
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).toMatch(/^@reference "tailwindcss\/theme\.css";\n/);
    }
  });

  it('CA-3: nenhum CSS de domínio define seletor compartilhado e cada um existe em um arquivo só', () => {
    const compartilhados = [
      '.menu', '.menu-button', '.menu-chevron', '.menu-count', '.menu-panel', '.icon-button',
      '.empty-state', '.empty-art', '.empty-art-shadow', '.empty-art-paper', '.empty-art-fold',
      '.empty-art-line', '.empty-art-spark', '.empty-art-mark', '.loading-area', '.loading-label',
      '.skeleton-row', '.load-error', '.update-error',
    ];
    const files = [join(appDir, 'globals.css'), ...cssFiles(join(srcDir, 'components')), ...cssFiles(join(srcDir, 'domains'))];
    /** Quem define o seletor: uma regra cuja lista começa por ele (`.empty-state p` define; `.filtered-empty .empty-art` e `.day-navigation .icon-button` só o usam). */
    const defines = (text: string, selector: string) => {
      const heads = [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{/g)].map((match) => match[1]);
      const pattern = new RegExp(`^${selector.replace('.', '\\.')}(?![\\w-])`);
      return heads.some((head) => head.split(',').some((item) => pattern.test(item.trim())));
    };
    const keyframes = '@keyframes skeleton-pulse';
    for (const selector of [...compartilhados, keyframes]) {
      const donos = files.filter((file) => {
        const text = readFileSync(file, 'utf8');
        return selector === keyframes ? text.includes(keyframes) : defines(text, selector);
      });
      const relativos = donos.map((file) => relative(srcDir, file));
      expect(relativos.filter((file) => file.startsWith('domains')), `${selector} em domains/`).toEqual([]);
      expect(relativos, `${selector} fora de domains/`).toHaveLength(1);
    }
  });
});
