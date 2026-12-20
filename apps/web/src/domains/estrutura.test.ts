import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = join(__dirname, '..');
const read = (file: string) => readFileSync(join(src, file), 'utf8');

/** Todos os arquivos de uma pasta de `src/`, em qualquer subpasta, com o caminho relativo a `src/`. */
const filesIn = (dir: string): string[] =>
  readdirSync(join(src, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => posix.join(posix.relative(src, entry.parentPath).split('\\').join('/'), entry.name));

const isSource = (file: string) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file);

const todosSources = filesIn('domains/todos').filter(isSource).filter((file) => basename(file) !== 'index.ts');
const lines = (file: string) => read(file).trimEnd().split('\n').length;
const byName = (name: string) => {
  const found = todosSources.filter((file) => basename(file) === name);
  expect(found).toHaveLength(1);
  return found[0];
};

/** Arquivos medidos no limite geral: tudo menos o painel, os detalhes e o hook de arrasto. */
const exempt = ['todos-panel.tsx', 'todo-details.tsx', 'use-todo-drag.ts'];

describe('estrutura de domains/todos', () => {
  it('CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas', () => {
    expect(todosSources.length).toBeGreaterThan(0);
    expect(lines(byName('todos-panel.tsx'))).toBeLessThanOrEqual(300);
    expect(lines(byName('todo-details.tsx'))).toBeLessThanOrEqual(150);
    const tooLong = todosSources.filter((file) => !exempt.includes(basename(file)) && lines(file) > 250);
    expect(tooLong).toEqual([]);
  });

  it('CA-4: cada arquivo de dados/ tem até 250 linhas, sem isenção', () => {
    const dados = todosSources.filter((file) => file.startsWith('domains/todos/dados/'));
    expect(dados.map((file) => basename(file)).sort()).toEqual(
      expect.arrayContaining(['todos-api.ts', 'todos-cache.ts', 'use-todos.ts']),
    );
    expect(dados.filter((file) => lines(file) > 250)).toEqual([]);
  });

  it('CA-3: todos-api.ts e todos-cache.ts não importam react, e todos-api.ts não importa o TanStack Query', () => {
    const imported = (name: string) => [...read(byName(name)).matchAll(/from\s+(['"])([^'"]+)\1/g)].map((match) => match[2]);
    for (const name of ['todos-api.ts', 'todos-cache.ts']) {
      expect(imported(name).filter((spec) => spec === 'react' || spec.startsWith('react/') || spec === 'react-dom')).toEqual([]);
    }
    expect(imported('todos-api.ts').filter((spec) => spec.startsWith('@tanstack/'))).toEqual([]);
  });

  it('CA-4: nenhum componente ou hook importa o painel, e a ficha usa o que o hook de arrasto exporta', () => {
    const importers = todosSources.filter((file) => basename(file) !== 'todos-panel.tsx'
      && /['"][^'"]*\/todos-panel(\.js)?['"]/.test(read(file)));
    expect(importers).toEqual([]);

    const drag = read(byName('use-todo-drag.ts'));
    for (const name of ['useTodoDrag', 'formatDropTargetLabel', 'isDragBlockedTarget']) {
      expect(drag).toMatch(new RegExp(`export function ${name}\\b`));
    }
    expect(read(byName('todo-drag-chip.tsx'))).toMatch(/formatDropTargetLabel[^;]*from '\.\/use-todo-drag'/);
  });
});

describe('estrutura de domains/kanban', () => {
  it('CA-11: nenhum arquivo do Kanban importa de domains/todos e lib/drag.ts não importa de domains/', () => {
    const arquivos = (dir: string) => filesIn(dir).filter((file) => /\.tsx?$/.test(file));
    const importaTodos = arquivos('domains/kanban').filter((file) => importsDe({ caminho: file, conteudo: read(file) }).some((alvo) => /^domains\/todos(\/|$)/.test(alvo)));
    expect(arquivos('domains/kanban').length).toBeGreaterThan(0);
    expect(importaTodos).toEqual([]);
    expect(importsDe({ caminho: 'lib/drag.ts', conteudo: read('lib/drag.ts') }).filter((alvo) => alvo.startsWith('domains/'))).toEqual([]);
  });

  it('CA-3: cada arquivo do domínio tem até 250 linhas e há arquivos para medir', () => {
    const kanbanSources = filesIn('domains/kanban').filter(isSource);
    expect(kanbanSources.length).toBeGreaterThan(0);
    expect(kanbanSources.filter((file) => lines(file) > 250)).toEqual([]);
  });
});

describe('estrutura de domains/mural', () => {
  it('CA-9: cada arquivo do mural tem até 250 linhas e há arquivos para medir', () => {
    const arquivos = filesIn('domains/mural');
    expect(arquivos.filter(isSource).length).toBeGreaterThan(0);
    expect(arquivos.filter((file) => lines(file) > 250)).toEqual([]);
  });

  it('CA-9: mural.css começa com o @reference e não tem cor em hex; as cores do papel são tokens do globals.css', () => {
    const css = read('domains/mural/mural.css');
    expect(css).toMatch(/^@reference "tailwindcss\/theme\.css";\n/);
    expect(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
    const globals = read('app/globals.css');
    for (const cor of ['amarelo', 'rosa', 'menta', 'ceu', 'pessego']) {
      expect(css, `mural.css usa --color-note-${cor}`).toContain(`var(--color-note-${cor})`);
      expect(globals, `--color-note-${cor} no globals.css`).toMatch(new RegExp(`--color-note-${cor}:\\s*#[0-9a-fA-F]{6};`));
    }
    const tsx = filesIn('domains/mural').filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));
    expect(tsx.filter((file) => /#[0-9a-fA-F]{6}\b/.test(read(file)))).toEqual([]);
  });
});

type Arquivo = { caminho: string; conteudo: string };

/** Caminhos importados por um arquivo, resolvidos para a raiz de `src/` (`@/x` e relativos). */
function importsDe({ caminho, conteudo }: Arquivo): string[] {
  const specs = [...conteudo.matchAll(/(?:from\s+|import\(\s*|import\s+|vi\.mock\(\s*)(['"])([^'"]+)\1/g)].map((match) => match[2]);
  return specs
    .filter((spec) => spec.startsWith('@/') || spec.startsWith('.'))
    .map((spec) => (spec.startsWith('@/') ? spec.slice(2) : posix.join(posix.dirname(caminho), spec)));
}

/**
 * Regras da fronteira entre domínios: `components/` e `lib/` nunca importam de `domains/`;
 * fora do domínio (app, outro domínio) só se entra pelo `index.ts`.
 */
export function violacoesDeFronteira(arquivos: Arquivo[]): string[] {
  const violacoes: string[] = [];
  for (const arquivo of arquivos) {
    const dono = arquivo.caminho.match(/^domains\/([^/]+)\//)?.[1];
    const compartilhado = /^(components|lib)\//.test(arquivo.caminho);
    for (const alvo of importsDe(arquivo)) {
      const match = alvo.match(/^domains\/([^/]+)(?:\/(.*))?$/);
      if (!match) continue;
      const [, dominio, resto] = match;
      if (compartilhado) violacoes.push(`${arquivo.caminho} importa de domains/ (${alvo})`);
      else if (dominio !== dono && resto !== undefined && resto !== 'index') {
        violacoes.push(`${arquivo.caminho} entra em ${alvo} sem passar pelo index.ts`);
      }
    }
  }
  return violacoes;
}

describe('chamadas à API', () => {
  it('CA-5: nenhum arquivo de domains/ chama fetch direto (só o apiFetch trata o 401)', () => {
    const fontes = filesIn('domains').filter(isSource);
    expect(fontes.length).toBeGreaterThan(0);
    expect(fontes.filter((file) => /\bfetch\s*\(/.test(read(file)))).toEqual([]);
  });
});

describe('fronteira entre domínios', () => {
  it('CA-5: app/ importa de domínios só pelo index.ts', () => {
    const appFiles = filesIn('app').filter(isSource);
    expect(appFiles.length).toBeGreaterThan(0);
    const alvos = appFiles.flatMap((file) => importsDe({ caminho: file, conteudo: read(file) }))
      .filter((alvo) => alvo.startsWith('domains/'));
    expect(alvos.length).toBeGreaterThan(0);
    expect(alvos.filter((alvo) => !/^domains\/[^/]+(\/index)?$/.test(alvo))).toEqual([]);
  });

  it('CA-6: a checagem aponta uma violação por regra e aceita os imports permitidos', () => {
    const ok = [
      { caminho: 'app/page.tsx', conteudo: "import { A } from '@/domains/todos';" },
      { caminho: 'app/page.tsx', conteudo: "import { A } from '@/domains/todos/index';" },
      { caminho: 'domains/todos/tarefa/item.tsx', conteudo: "import { b } from '../dados/use-todos';\nimport { c } from '@/components/ui/button';" },
      { caminho: 'domains/todos/tarefa/item.tsx', conteudo: "import { H } from '@/domains/health';" },
    ];
    expect(violacoesDeFronteira(ok)).toEqual([]);

    const dePasta = (caminho: string, conteudo: string) => violacoesDeFronteira([{ caminho, conteudo }]);
    expect(dePasta('app/page.tsx', "import { x } from '@/domains/todos/dados/use-todos';")).toHaveLength(1);
    expect(dePasta('domains/health/api-status.tsx', "import { x } from '../todos/dados/use-todos';")).toHaveLength(1);
    expect(dePasta('domains/health/api-status.tsx', "import { x } from '@/domains/todos/dados/use-todos';")).toHaveLength(1);
    expect(dePasta('components/menu-button.tsx', "import { x } from '@/domains/todos';")).toHaveLength(1);
    expect(dePasta('lib/dates.ts', "import { x } from '@/domains/todos/lib/todo-utils';")).toHaveLength(1);
  });

  it('CA-6: no código real, ninguém importa de dentro de outro domínio e components/ e lib/ não importam de domains/', () => {
    const arquivos = ['app', 'components', 'lib', 'domains']
      .flatMap(filesIn)
      .filter((file) => /\.tsx?$/.test(file) && basename(file) !== 'estrutura.test.ts')
      .map((caminho) => ({ caminho, conteudo: read(caminho) }));
    expect(arquivos.length).toBeGreaterThan(0);
    expect(violacoesDeFronteira(arquivos)).toEqual([]);
  });
});

describe('estilo próprio do kanban', () => {
  it('CA-13: nenhum .tsx do kanban usa classe todo-* e o erro tem estilo próprio só com tokens no kanban.css', () => {
    const tsx = filesIn('domains/kanban').filter(isSource).filter((file) => file.endsWith('.tsx'));
    expect(tsx.length).toBeGreaterThan(0);
    expect(tsx.filter((file) => /\btodo-[a-z]/.test(read(file)))).toEqual([]);
    const css = read('domains/kanban/kanban.css');
    const bloco = css.match(/\.kanban-alert\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(bloco).toContain('var(--color-danger)');
    expect(bloco).toContain('var(--color-danger-surface)');
    expect(bloco).toContain('var(--color-line)');
    expect(bloco).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(tsx.filter((file) => !read(file).includes('kanban-alert') && /role="alert"/.test(read(file)) && /form-error|card-error/.test(read(file)))).toEqual([]);
  });
});
