import { expect, type Page, type Route } from '@playwright/test';
import { test } from './conta.js';
import type { Todo } from '@lista-tarefas/contracts';
import { abrirMenu } from './menus.js';
import { criarProjeto, quadroUrl } from './projetos.js';

// Acessibilidade e layout que só o navegador consegue provar (CA-3, CA-10, CA-11 e CA-12 do TESTE-2).
const item = (id: number, title: string, done = false): Todo => ({
  id,
  title,
  done,
  createdAt: `2026-01-0${(id % 8) + 1}T00:00:00.000Z`,
  plannedDate: `2026-01-0${(id % 8) + 1}`,
  priority: 'media',
});

async function respond(route: Route, value: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(value),
  });
}

async function seedTodos(page: Page, initial: Todo[]) {
  let current = [...initial];
  let nextId = Math.max(100, ...initial.map(({ id }) => id)) + 1;
  await page.route((url) => url.pathname === '/api/todos', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') return respond(route, current);
    if (request.method() === 'POST') {
      const { title } = request.postDataJSON() as { title: string };
      const created = item(nextId++, title);
      current = [...current, created];
      return respond(route, created, 201);
    }
    return route.continue();
  });
  await page.route('**/api/todos/*', async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    const id = Number(new URL(route.request().url()).pathname.split('/').pop());
    const { done } = route.request().postDataJSON() as { done: boolean };
    const updated = current.find((todo) => todo.id === id);
    if (!updated) return respond(route, { message: 'not found' }, 404);
    const result = { ...updated, done };
    current = current.map((todo) => (todo.id === id ? result : todo));
    return respond(route, result);
  });
}

test.describe('acessibilidade da lista de tarefas', () => {
  test('CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas', async ({ page }) => {
    const title = 'T'.repeat(200);
    await seedTodos(page, [item(1, title)]);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const checkbox = page.getByRole('checkbox', { name: title });
      await expect(checkbox).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toBeVisible();
      const measurements = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
        title: [...document.querySelector('.todo-item')!.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(''),
        titleWidth: document.querySelector('.todo-item')!.clientWidth,
        titleScrollWidth: document.querySelector('.todo-item')!.scrollWidth,
      }));
      expect(measurements.document).toBeLessThanOrEqual(measurements.viewport);
      expect(measurements.title).toBe(title);
      expect(measurements.titleScrollWidth).toBeLessThanOrEqual(measurements.titleWidth + 1);
      const titleStyle = await page.getByRole('listitem').evaluate((node) => {
        const style = getComputedStyle(node);
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = node.getBoundingClientRect();
        return {
          fontSize: Number.parseFloat(style.fontSize),
          lineHeight: Number.parseFloat(style.lineHeight),
          overflow: style.overflow,
          clamp: style.getPropertyValue('-webkit-line-clamp'),
          rectsInside: [...range.getClientRects()].every((rect) =>
            rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.bottom <= box.bottom + 1),
        };
      });
      // Piso de 14 px: o dono pediu a lista mais compacta (título em 1,125rem ≈ 14,4 px, antes 16 px).
      expect(titleStyle.fontSize).toBeGreaterThanOrEqual(14);
      expect(titleStyle.lineHeight).toBeGreaterThan(titleStyle.fontSize);
      expect(titleStyle.overflow).toBe('visible');
      expect(titleStyle.clamp).toBe('none');
      expect(titleStyle.rectsInside).toBe(true);
      if (width === 320) {
        const height = await page.getByRole('textbox', { name: 'Nova tarefa' })
          .evaluate((node) => node.getBoundingClientRect().height);
        expect(height).toBeLessThan(80);
      }
      await checkbox.click();
      await expect(checkbox).toBeChecked();
      await abrirMenu(page, 'Filtros');
      await page.getByRole('button', { name: 'Pendentes' }).click();
      await expect(checkbox).toBeHidden();
      await page.getByRole('button', { name: 'Todas' }).click();
      await expect(checkbox).toBeChecked();
      // Fecha o menu (Esc) antes de voltar à tarefa: em telas estreitas ele cobre a lista.
      await page.keyboard.press('Escape');
      await checkbox.click();
      await expect(checkbox).not.toBeChecked();
    }
    // Zoom 400% numa janela de 1280px deixa 320 CSS pixels para reflow.
    await page.setViewportSize({ width: 320, height: 225 });
    await page.goto('/');
    await expect(page.getByRole('checkbox', { name: title })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByRole('textbox', { name: 'Nova tarefa' }).fill('Criada no reflow');
    await page.getByRole('button', { name: 'Adicionar' }).click();
    await expect(page.getByRole('checkbox', { name: 'Criada no reflow' })).toBeVisible();
  });

  test('CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis', async ({ page }) => {
    let releaseGet!: () => void;
    const getGate = new Promise<void>((resolve) => { releaseGet = resolve; });
    await page.route((url) => url.pathname === '/api/todos', async (route) => {
      if (route.request().method() === 'GET') {
        await getGate;
        return respond(route, [item(1, 'Com movimento reduzido')]);
      }
      if (route.request().method() === 'POST') {
        const { title } = route.request().postDataJSON() as { title: string };
        return respond(route, item(2, title), 201);
      }
      return route.continue();
    });
    await page.route('**/api/todos/*', async (route) => {
      const id = Number(new URL(route.request().url()).pathname.split('/').pop());
      const { done } = route.request().postDataJSON() as { done: boolean };
      return respond(route, item(id, id === 1 ? 'Com movimento reduzido' : 'Sem movimento', done));
    });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await page.addInitScript(() => {
      const observed = window as Window & { __reducedMotionEvents?: string[] };
      observed.__reducedMotionEvents = [];
      document.addEventListener('animationstart', (event) => {
        observed.__reducedMotionEvents?.push(`animation:${(event as AnimationEvent).animationName}`);
      }, true);
      document.addEventListener('transitionrun', (event) => {
        observed.__reducedMotionEvents?.push(`transition:${(event as TransitionEvent).propertyName}`);
      }, true);
    });
    await page.goto('/');
    const assertNoMotion = async () => {
      const motion = await page.evaluate(() => {
        const events = (window as Window & { __reducedMotionEvents?: string[] }).__reducedMotionEvents ?? [];
        const elements = [...document.querySelectorAll('*')];
        const durations = elements.flatMap((element) => {
          const style = getComputedStyle(element);
          return [...style.animationDuration.split(','), ...style.transitionDuration.split(',')]
            .map((duration) => Number.parseFloat(duration) || 0);
        });
        return {
          events,
          durations,
          activeAnimations: document.getAnimations().length,
        };
      });
      expect(motion.events).toEqual([]);
      expect(motion.durations.every((duration) => duration <= 0.0001)).toBe(true);
      expect(motion.activeAnimations).toBe(0);
    };
    const card = page.locator('.todos-card');
    const transition = await card.evaluate((node) => getComputedStyle(node).transitionDuration);
    expect(transition.split(',').every((duration) => Number.parseFloat(duration) <= 0.0001)).toBe(true);
    await expect(page.locator('.todo-skeleton')).toBeVisible();
    const pulse = await page.locator('.skeleton-row i').first().evaluate((node) => getComputedStyle(node).animationDuration);
    expect(Number.parseFloat(pulse)).toBeLessThanOrEqual(0.0001);
    await assertNoMotion();
    releaseGet();
    await expect(page.getByRole('checkbox', { name: 'Com movimento reduzido' })).toBeVisible();
    const input = page.getByRole('textbox', { name: 'Nova tarefa' });
    await input.fill('Sem movimento');
    const addButton = page.getByRole('button', { name: 'Adicionar' });
    await addButton.hover();
    await assertNoMotion();
    await page.mouse.down();
    await assertNoMotion();
    await page.mouse.up();
    await expect(page.getByRole('checkbox', { name: 'Sem movimento' })).toBeVisible();
    await assertNoMotion();
    const creationMotion = await page.getByRole('listitem').filter({ hasText: 'Sem movimento' })
      .evaluate((node) => getComputedStyle(node).animationDuration);
    expect(Number.parseFloat(creationMotion)).toBeLessThanOrEqual(0.0001);
    const checkbox = page.getByRole('checkbox', { name: 'Com movimento reduzido' });
    await checkbox.hover();
    await assertNoMotion();
    await page.mouse.down();
    await assertNoMotion();
    await page.mouse.up();
    await expect(checkbox).toBeChecked();
    await assertNoMotion();
    await abrirMenu(page, 'Filtros');
    await assertNoMotion();
    const pendingFilter = page.getByRole('button', { name: 'Pendentes' });
    await pendingFilter.hover();
    await assertNoMotion();
    await page.mouse.down();
    await assertNoMotion();
    await page.mouse.up();
    await expect(page.getByRole('checkbox', { name: 'Com movimento reduzido' })).toBeHidden();
    await expect(page.locator('.todo-item').filter({ hasText: 'Com movimento reduzido' })).toHaveCount(0);
    await assertNoMotion();
    await page.getByRole('checkbox', { name: 'Sem movimento' }).click();
    await expect(page.locator('.todo-item').filter({ hasText: 'Sem movimento' })).toHaveCount(0);
    await abrirMenu(page, 'Filtros');
    await page.getByRole('button', { name: 'Concluídas' }).click();
    await expect(page.getByRole('checkbox', { name: 'Com movimento reduzido' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Sem movimento' })).toBeChecked();
    await expect(page.locator('.todo-item')).toHaveCount(2);
    await assertNoMotion();
    await page.emulateMedia({ colorScheme: 'dark' });
    // Contraste (não a cor exata) dos textos e dos controles sobre o cartão: 4,5:1 no texto, 3:1 nas bordas.
    const sobreOCartao = await page.evaluate(() => {
      const luz = (cor: string) => cor.match(/[\d.]+/g)!.slice(0, 3).map(Number)
        .map((canal) => {
          const s = canal / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        }).reduce((soma, canal, indice) => soma + canal * [0.2126, 0.7152, 0.0722][indice], 0);
      const razao = (a: string, b: string) => {
        const [alto, baixo] = [luz(a), luz(b)].sort((x, y) => y - x);
        return (alto + 0.05) / (baixo + 0.05);
      };
      const fundo = getComputedStyle(document.querySelector('.todos-card')!).backgroundColor;
      const estilo = (seletor: string) => getComputedStyle(document.querySelector(seletor)!);
      return {
        titulo: razao(estilo('.list-heading h3').color, fundo),
        contagem: razao(estilo('.task-count').color, fundo),

        filtro: razao(estilo('.todo-filters button').borderTopColor, fundo),
      };
    });
    expect(sobreOCartao.titulo).toBeGreaterThanOrEqual(4.5);
    expect(sobreOCartao.contagem).toBeGreaterThanOrEqual(4.5);
    // O campo de nova tarefa não tem borda (decisão do dono): ele se distingue do cartão pelo fundo.
    expect(await page.locator('.todo-form input[type="text"]').evaluate((campo) => getComputedStyle(campo).backgroundColor))
      .not.toBe(await page.locator('.todos-card').evaluate((cartao) => getComputedStyle(cartao).backgroundColor));
    expect(sobreOCartao.filtro).toBeGreaterThanOrEqual(3);
    await assertNoMotion();
  });

  test('CA-11: mantém contraste AA de texto, componentes e foco nos temas escuro e claro', async ({ page }) => {
    await seedTodos(page, [item(1, 'Contraste')]);
    await page.route('**/api/health', (route) => respond(route, { status: 'unavailable' }, 503));
    await page.route((url) => url.pathname === '/api/todos', async (route) => {
      if (route.request().method() === 'GET') return respond(route, [item(1, 'Contraste')]);
      if (route.request().method() === 'POST') return respond(route, { message: 'Título inválido' }, 400);
      return route.continue();
    });
    const contrastSamples = async () => page.evaluate(() => {
      const parse = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = (color: string) => {
        const channels = parse(color).map((channel) => {
          const s = channel / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      };
      const ratio = (a: string, b: string) => {
        const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (values[0] + 0.05) / (values[1] + 0.05);
      };
      const solidBackground = (element: Element) => {
        let current: Element | null = element;
        while (current) {
          const color = getComputedStyle(current).backgroundColor;
          if (!color.startsWith('rgba') || Number(color.split(',')[3]?.replace(')', '')) > 0) return color;
          current = current.parentElement;
        }
        return getComputedStyle(document.documentElement).backgroundColor;
      };
      const nodes = [
        document.querySelector('h1')!,
        document.querySelector('.todo-item')!,
        document.querySelector('.todo-form label')!,
        document.querySelector('[data-status]')!,
        document.querySelector('.todo-filters button[aria-pressed="true"]')!,
        document.querySelector('.todo-item input')!,
        document.querySelector('.todo-error')!,
      ];
      return nodes.map((node) => ({
        ratio: ratio(getComputedStyle(node).color, solidBackground(node)),
        fontSize: Number.parseFloat(getComputedStyle(node).fontSize),
        borderRatio: ratio(getComputedStyle(node).borderTopColor, solidBackground(node.parentElement ?? node)),
      }));
    });
    for (const colorScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      await expect(page.getByRole('checkbox', { name: 'Contraste' })).toBeVisible();
      await expect(page.getByText('API: indisponível')).toBeVisible();
      await page.getByRole('textbox', { name: 'Nova tarefa' }).fill('Inválida');
      await page.getByRole('button', { name: 'Adicionar' }).click();
      await expect(page.getByText('Título inválido')).toBeVisible();
      await abrirMenu(page, 'Filtros');
      const samples = await contrastSamples();
      for (const [index, sample] of samples.entries()) {
        if (index === 5) {
          expect(sample.borderRatio, `${colorScheme} checkbox`).toBeGreaterThanOrEqual(3);
          continue;
        }
        expect(sample.ratio, `${colorScheme} text sample ${index}`).toBeGreaterThanOrEqual(sample.fontSize >= 24 ? 3 : 4.5);
        if (index === 4) {
          expect(sample.borderRatio, `${colorScheme} component ${index}`).toBeGreaterThanOrEqual(3);
        }
      }
      const input = page.getByRole('textbox', { name: 'Nova tarefa' });
      await input.focus();
      const focus = await input.evaluate((node) => {
        const style = getComputedStyle(node);
        const channels = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
        const luminance = (color: string) => channels(color).map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
        const values = [luminance(style.outlineColor), luminance(style.backgroundColor)].sort((a, b) => b - a);
        return {
          width: Number.parseFloat(style.outlineWidth),
          color: style.outlineColor,
          background: style.backgroundColor,
          ratio: (values[0] + 0.05) / (values[1] + 0.05),
        };
      });
      expect(focus.width).toBeGreaterThanOrEqual(2);
      expect(focus.color).not.toBe(focus.background);
      expect(focus.ratio).toBeGreaterThanOrEqual(3);
      const additional = await page.evaluate(() => {
        const ratio = (a: string, b: string) => {
          const light = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
            .map((channel) => {
              const s = channel / 255;
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
          const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
          return (high + 0.05) / (low + 0.05);
        };
        const solidBackground = (element: Element) => {
          let current: Element | null = element;
          while (current) {
            const color = getComputedStyle(current).backgroundColor;
            if (!color.startsWith('rgba') || Number(color.split(',')[3]?.replace(')', '')) > 0) return color;
            current = current.parentElement;
          }
          return getComputedStyle(document.documentElement).backgroundColor;
        };
        const input = document.querySelector<HTMLInputElement>('.todo-form input')!;
        const card = getComputedStyle(document.querySelector('.todos-card')!).backgroundColor;
        const field = getComputedStyle(input);
        const controls = [...document.querySelectorAll('.todo-filters button, .add-button')];
        const check = document.querySelector<HTMLInputElement>('.todo-item input')!;
        return {
          placeholder: ratio(getComputedStyle(input, '::placeholder').color, field.backgroundColor),
          value: ratio(field.color, field.backgroundColor),
          fieldBackground: field.backgroundColor,
          cardBackground: card,
          controls: controls.map((node) => {
            const style = getComputedStyle(node);
            return { text: ratio(style.color, style.backgroundColor), edge: ratio(style.borderTopColor, card) };
          }),
          checkbox: ratio(getComputedStyle(check).borderTopColor, solidBackground(check.parentElement!)),
        };
      });
      expect(additional.placeholder, `${colorScheme} placeholder`).toBeGreaterThanOrEqual(4.5);
      expect(additional.value, `${colorScheme} input`).toBeGreaterThanOrEqual(4.5);
      // Campo de nova tarefa sem borda (decisão do dono, DESIGN.md): conta o fundo, diferente do cartão.
      expect(additional.fieldBackground, `${colorScheme} fundo do campo`).not.toBe(additional.cardBackground);
      for (const control of additional.controls) {
        expect(control.text, `${colorScheme} texto do controle`).toBeGreaterThanOrEqual(4.5);
        expect(control.edge, `${colorScheme} borda do controle`).toBeGreaterThanOrEqual(3);
      }
      expect(additional.checkbox, `${colorScheme} checkbox`).toBeGreaterThanOrEqual(3);
    }
  });

  test('CA-11: o ícone Detalhes e o texto do painel passam AA e o foco do botão é visível', async ({ page }) => {
    const hoje = new Date();
    const plannedDate = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    const tarefas: Todo[] = [
      { ...item(1, 'Sem texto'), plannedDate },
      { ...item(2, 'Com texto'), plannedDate, description: 'Veja https://exemplo.com/a e leia.' },
    ];
    await page.route('**/api/health', (route) => respond(route, { status: 'ok' }));
    await page.route((url) => url.pathname === '/api/todos', (route) => respond(route, tarefas));
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/');
    const razao = (alvo: ReturnType<Page['locator']>) => alvo.evaluate((node) => {
      const light = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
        .map((channel) => {
          const s = channel / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      let parent: Element | null = node;
      while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
      const [high, low] = [light(getComputedStyle(node).color), light(getComputedStyle(parent ?? document.body).backgroundColor)].sort((a, b) => b - a);
      return (high + 0.05) / (low + 0.05);
    });
    for (const nome of ['Detalhes de Sem texto', 'Detalhes de Com texto (com descrição)']) {
      const botao = page.getByRole('button', { name: nome });
      await expect(botao).toBeVisible();
      expect(await razao(botao), `${nome} na linha`).toBeGreaterThanOrEqual(3);
      await botao.hover();
      await expect.poll(() => razao(botao), { message: `${nome} no hover` }).toBeGreaterThanOrEqual(3);
    }
    await page.getByRole('button', { name: 'Detalhes de Com texto (com descrição)' }).click();
    const painel = page.getByRole('region', { name: 'Detalhes de Com texto' });
    await expect(painel).toBeFocused();
    for (const alvo of [painel.locator('.todo-description'), painel.getByRole('link'), painel.locator('.todo-details-footer dt').first(), painel.locator('.todo-details-footer dd').first()]) {
      expect(await razao(alvo)).toBeGreaterThanOrEqual(4.5);
    }
    const botao = page.getByRole('button', { name: 'Detalhes de Sem texto' });
    await botao.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(botao).toBeFocused();
    const foco = await botao.evaluate((node) => {
      const light = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
        .map((channel) => {
          const s = channel / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      const style = getComputedStyle(node);
      let fundoReal: Element | null = node.closest('li');
      while (fundoReal && getComputedStyle(fundoReal).backgroundColor === 'rgba(0, 0, 0, 0)') fundoReal = fundoReal.parentElement;
      const background = getComputedStyle(fundoReal ?? document.body).backgroundColor;
      const [high, low] = [light(style.outlineColor), light(background)].sort((a, b) => b - a);
      return { width: Number.parseFloat(style.outlineWidth), estilo: style.outlineStyle, ratio: (high + 0.05) / (low + 0.05) };
    });
    expect(foco.width).toBeGreaterThanOrEqual(2);
    expect(foco.estilo).not.toBe('none');
    expect(foco.ratio).toBeGreaterThanOrEqual(3);
  });

  test('CA-12: opera formulário, filtros e conclusão por teclado nos temas escuro e claro', async ({ page }) => {
    let current: Todo[] = [];
    await page.route((url) => url.pathname === '/api/todos', async (route) => {
      if (route.request().method() === 'GET') return respond(route, current);
      if (route.request().method() === 'POST') {
        const { title } = route.request().postDataJSON() as { title: string };
        const created = item(20, title);
        current = [...current, created];
        return respond(route, created, 201);
      }
      return route.continue();
    });
    await page.route('**/api/todos/*', async (route) => {
      const id = Number(new URL(route.request().url()).pathname.split('/').pop());
      const { done } = route.request().postDataJSON() as { done: boolean };
      const todo = current.find((candidate) => candidate.id === id)!;
      const updated = { ...todo, done };
      current = current.map((candidate) => candidate.id === id ? updated : candidate);
      return respond(route, updated);
    });
    for (const colorScheme of ['dark', 'light'] as const) {
      current = [item(1, 'Teclado')];
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      const input = page.getByRole('textbox', { name: 'Nova tarefa' });
      await input.focus();
      await expect(input).toBeFocused();
      const visibleFocus = async (control: typeof input) => {
        const outline = await control.evaluate((node) => {
          const style = getComputedStyle(node);
          let parent = node.parentElement;
          while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
          const background = getComputedStyle(parent ?? document.body).backgroundColor;
          const light = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
            .map((channel) => {
              const s = channel / 255;
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
          const [high, low] = [light(style.outlineColor), light(background)].sort((a, b) => b - a);
          return { width: Number.parseFloat(style.outlineWidth), style: style.outlineStyle, ratio: (high + 0.05) / (low + 0.05) };
        });
        expect(outline.width).toBeGreaterThanOrEqual(2);
        expect(outline.style).not.toBe('none');
        expect(outline.ratio).toBeGreaterThanOrEqual(3);
      };
      await visibleFocus(input);
      await expect(input).toHaveAccessibleName('Nova tarefa');
      await input.fill(`Enter ${colorScheme}`);
      await input.press('Enter');
      await expect(page.getByRole('checkbox', { name: `Enter ${colorScheme}` })).toBeVisible();
      // A ordem do Tab segue a ordem visual. Mês/ano e Filtros são menus na ponta direita da
      // barra (visual limpo): Enter abre o menu e o Tab entra nele, logo depois do botão.
      const tab = async (control: ReturnType<Page['locator']>) => {
        await page.keyboard.press('Tab');
        await expect(control).toBeFocused();
      };
      await page.getByRole('button', { name: 'Dia', exact: true }).focus();
      await tab(page.getByRole('button', { name: 'Semana', exact: true }));
      await tab(page.getByRole('button', { name: 'Mês', exact: true }));
      const mesAno = page.getByRole('button', { name: /^Mês e ano/ });
      await tab(mesAno);
      await visibleFocus(mesAno);
      await page.keyboard.press('Enter');
      await expect(mesAno).toHaveAttribute('aria-expanded', 'true');
      await tab(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Mês'));
      await tab(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Ano'));
      await page.keyboard.press('Escape');
      await expect(mesAno).toBeFocused();
      await expect(mesAno).toHaveAttribute('aria-expanded', 'false');
      const filtros = page.getByRole('button', { name: /^Filtros/ });
      await tab(filtros);
      await page.keyboard.press('Enter');
      await expect(filtros).toHaveAttribute('aria-expanded', 'true');
      await tab(page.getByRole('button', { name: 'Todas' }));
      await visibleFocus(page.getByRole('button', { name: 'Todas' }));
      await tab(page.getByRole('button', { name: 'Pendentes' }));
      await tab(page.getByRole('button', { name: 'Concluídas' }));
      await tab(page.getByLabel('Filtrar importância'));
      await tab(page.getByLabel('Buscar tarefas'));
      const nav = page.getByRole('navigation', { name: 'Navegação do dia' });
      await tab(nav.getByRole('button', { name: 'Semana anterior' }));
      const dias = page.getByRole('group', { name: 'Faixa de dias' }).getByRole('button');
      for (let index = 0; index < 7; index++) await tab(dias.nth(index));
      await tab(nav.getByRole('button', { name: 'Próxima semana' }));
      await tab(nav.getByRole('button', { name: 'Hoje' }));
      await tab(input);
      await tab(page.getByRole('button', { name: 'Adicionar' }));
      await visibleFocus(page.getByRole('button', { name: 'Adicionar' }));
      await tab(page.getByLabel('Data planejada'));
      // O campo de data tem vários segmentos de Tab no Chromium: segue direto para a importância.
      await page.getByLabel('Importância', { exact: true }).focus();
      await expect(page.getByLabel('Importância', { exact: true })).toBeFocused();
      await tab(page.getByRole('checkbox', { name: 'Teclado' }));
      await visibleFocus(page.getByRole('checkbox', { name: 'Teclado' }));
      await tab(page.getByRole('button', { name: 'Detalhes de Teclado' }));
      await visibleFocus(page.getByRole('button', { name: 'Detalhes de Teclado' }));
      await tab(page.getByRole('button', { name: 'Excluir Teclado' }));
      await visibleFocus(page.getByRole('button', { name: 'Excluir Teclado' }));
      await tab(page.getByRole('combobox', { name: 'Importância de Teclado' }));
      await tab(page.getByRole('checkbox', { name: `Enter ${colorScheme}` }));
      await page.getByRole('button', { name: 'Pendentes' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Pendentes' })).toHaveAttribute('aria-pressed', 'true');
      const checkbox = page.getByRole('checkbox', { name: `Enter ${colorScheme}` });
      await checkbox.focus();
      await expect(checkbox).toBeFocused();
      await page.keyboard.press('Space');
      await expect(checkbox).toBeHidden();
      const completedFilter = page.getByRole('button', { name: 'Concluídas' });
      await completedFilter.focus();
      await page.keyboard.press('Enter');
      await expect(checkbox).toBeChecked();
      await expect(checkbox).toHaveAccessibleName(`Enter ${colorScheme}`);
      await checkbox.focus();
      await page.keyboard.press('Space');
      await expect(checkbox).toBeHidden();
      const pendingFilter = page.getByRole('button', { name: 'Pendentes' });
      await pendingFilter.focus();
      await page.keyboard.press('Enter');
      await expect(checkbox).not.toBeChecked();
    }
  });

  test('faixa de dias no celular: o dia aberto fica visível dentro da faixa, ao carregar e ao mudar de dia', async ({ page }) => {
    await page.route((url) => url.pathname === '/api/todos', (route) => respond(route, []));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const faixa = page.getByRole('group', { name: 'Faixa de dias' });
    const aberto = faixa.getByRole('button', { pressed: true });
    const dentro = async () => {
      const [area, dia] = await Promise.all([faixa.boundingBox(), aberto.boundingBox()]);
      expect(dia!.x).toBeGreaterThanOrEqual(area!.x - 1);
      expect(dia!.x + dia!.width).toBeLessThanOrEqual(area!.x + area!.width + 1);
    };
    await expect(aberto).toBeVisible();
    await expect(async () => { await dentro(); }).toPass();
    await faixa.getByRole('button', { name: /^domingo/ }).click();
    await expect(aberto).toHaveAccessibleName(/^domingo/);
    await expect(async () => { await dentro(); }).toPass();
  });
});

// TESTE-13: no Dia a lista fica direto sobre o fundo escuro (sem cor própria); a Semana mantém o fundo.
test.describe('lista do Dia sem fundo próprio', () => {
  const ontem = () => {
    const data = new Date();
    data.setDate(data.getDate() - 1);
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  };
  const hoje = () => {
    const data = new Date();
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  };
  const tarefasDoDia = (): Todo[] => [
    { ...item(1, 'Pendente alta'), plannedDate: hoje(), priority: 'alta' },
    { ...item(2, 'Concluída baixa'), plannedDate: hoje(), priority: 'baixa', done: true },
    { ...item(3, 'Pendente média'), plannedDate: hoje(), priority: 'media' },
    { ...item(4, 'Atrasada de ontem'), plannedDate: ontem(), priority: 'media' },
  ];
  const abrir = async (page: Page) => {
    await page.route('**/api/health', (route) => respond(route, { status: 'ok' }));
    await page.route((url) => url.pathname === '/api/todos', (route) => respond(route, tarefasDoDia()));
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('checkbox', { name: 'Pendente alta' })).toBeVisible();
  };
  // Mesma lógica do CA-11: o fundo real é o do primeiro ancestral com alfa > 0.
  const medidas = (page: Page, seletor: string) => page.locator(seletor).first().evaluate((node) => {
    const canais = (cor: string) => cor.match(/[\d.]+/g)!.map(Number);
    const luz = (cor: string) => canais(cor).slice(0, 3)
      .map((canal) => {
        const s = canal / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      }).reduce((soma, canal, indice) => soma + canal * [0.2126, 0.7152, 0.0722][indice], 0);
    const razao = (a: string, b: string) => {
      const [alto, baixo] = [luz(a), luz(b)].sort((x, y) => y - x);
      return (alto + 0.05) / (baixo + 0.05);
    };
    const solido = (elemento: Element | null) => {
      let atual = elemento;
      while (atual) {
        const cor = getComputedStyle(atual).backgroundColor;
        const cores = canais(cor);
        if ((cores[3] ?? 1) > 0) return cor;
        atual = atual.parentElement;
      }
      return getComputedStyle(document.documentElement).backgroundColor;
    };
    const estilo = getComputedStyle(node);
    const li = node.closest('li');
    return {
      texto: razao(estilo.color, solido(node)),
      borda: razao(estilo.borderTopColor, solido(node.parentElement)),
      foco: razao(estilo.outlineColor, solido(li ?? node)),
      fundoProprio: canais(estilo.backgroundColor)[3] ?? 1,
      fundoSolido: solido(node),
      fundoCartao: getComputedStyle(document.querySelector('.todos-card')!).backgroundColor,
    };
  });

  test('CA-1: a lista e as linhas do Dia não têm fundo próprio, só o do cartão escuro', async ({ page }) => {
    await abrir(page);
    const lista = await medidas(page, 'ul[aria-label="Tarefas"]');
    const linha = await medidas(page, 'ul[aria-label="Tarefas"] > li.todo-item');
    expect(lista.fundoProprio).toBe(0);
    expect(linha.fundoProprio).toBe(0);
    expect(linha.fundoSolido).toBe(linha.fundoCartao);
  });

  test('CA-2: cada linha depois da primeira tem borda superior de 1 px visível', async ({ page }) => {
    await abrir(page);
    const segunda = await page.locator('ul[aria-label="Tarefas"] > li.todo-item').nth(1).evaluate((node) => {
      const estilo = getComputedStyle(node);
      const alfa = estilo.borderTopColor.match(/[\d.]+/g)!.map(Number)[3] ?? 1;
      return { largura: estilo.borderTopWidth, estilo: estilo.borderTopStyle, alfa, cor: estilo.borderTopColor, fundo: getComputedStyle(document.querySelector('.todos-card')!).backgroundColor };
    });
    expect(segunda.largura).toBe('1px');
    expect(segunda.estilo).toBe('solid');
    expect(segunda.alfa).toBeGreaterThan(0);
    expect(segunda.cor).not.toBe(segunda.fundo);
  });

  test('CA-3: textos, ícones, selos, caixa e foco passam AA contra o fundo escuro real', async ({ page }) => {
    await abrir(page);
    const texto = async (seletor: string, minimo = 4.5) => {
      expect((await medidas(page, seletor)).texto, seletor).toBeGreaterThanOrEqual(minimo);
    };
    await texto('li:has(input[aria-label="Pendente alta"])');
    await texto('li:has(input[aria-label="Concluída baixa"])');
    await texto('.todo-overdue-label');
    await texto('button[aria-label="Detalhes de Pendente alta"]', 3);
    await texto('button[aria-label="Excluir Pendente alta"]', 3);
    for (const selo of ['Importância de Pendente alta', 'Importância de Pendente média', 'Importância de Concluída baixa']) {
      await texto(`select[aria-label="${selo}"]`);
    }
    expect((await medidas(page, 'input[aria-label="Pendente alta"]')).borda).toBeGreaterThanOrEqual(3);
    const caixa = page.getByRole('checkbox', { name: 'Pendente alta' });
    await caixa.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(caixa).toBeFocused();
    const foco = await medidas(page, 'input[aria-label="Pendente alta"]');
    expect(foco.foco).toBeGreaterThanOrEqual(3);
    await expect(caixa).toHaveCSS('outline-style', 'solid');
  });

  test('CA-5: a confirmação de excluir passa AA contra o fundo escuro real', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Excluir Pendente alta' }).click();
    const confirmacao = page.getByRole('alertdialog');
    await expect(confirmacao.getByText('Excluir esta tarefa?')).toBeVisible();
    for (const seletor of ['.todo-delete-confirm p', '.todo-delete-confirm .todo-confirm-delete', '.todo-delete-confirm button:not(.todo-confirm-delete)']) {
      expect((await medidas(page, seletor)).texto, seletor).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('CA-6: na Semana as linhas continuam com fundo opaco', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    const linha = page.locator('.week-day-list li.todo-item').first();
    await expect(linha).toBeVisible();
    expect((await medidas(page, '.week-day-list li.todo-item')).fundoProprio).toBe(1);
  });

  test('CA-9: o hover da linha do Dia é cinza neutro, diferente do azul; na Semana continua o azul', async ({ page }) => {
    await abrir(page);
    const lerFundo = (linha: ReturnType<Page['locator']>) => linha.evaluate((node) => {
      const contexto = document.createElement('canvas').getContext('2d')!;
      const normalizar = (cor: string) => {
        contexto.clearRect(0, 0, 1, 1);
        contexto.fillStyle = cor;
        contexto.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = contexto.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      return {
        fundo: normalizar(getComputedStyle(node).backgroundColor),
        azul: normalizar(getComputedStyle(document.documentElement).getPropertyValue('--color-surface-hover').trim()),
      };
    });

    const linhaDia = page.locator('ul[aria-label="Tarefas"] > li.todo-item').filter({ hasText: 'Pendente média' });
    await linhaDia.hover();
    await expect.poll(async () => (await lerFundo(linhaDia)).fundo[3]).toBeGreaterThan(0);
    const dia = await lerFundo(linhaDia);
    const [r, g, b] = dia.fundo;
    expect(Math.max(r, g, b) - Math.min(r, g, b), 'canais R, G e B quase iguais').toBeLessThanOrEqual(8);
    expect(dia.fundo.slice(0, 3)).not.toEqual(dia.azul.slice(0, 3));

    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    const linhaSemana = page.locator('.week-day-list li.todo-item').first();
    await linhaSemana.hover();
    await expect.poll(async () => {
      const semana = await lerFundo(linhaSemana);
      return semana.fundo.join(',') === semana.azul.join(',');
    }).toBe(true);
  });

  test('CA-10: no hover do Dia, textos e ícones passam AA contra o fundo real do hover', async ({ page }) => {
    await abrir(page);
    const razoes = (seletor: string, linhaSeletor: string) => page.locator(seletor).first().evaluate((node, linhaSel) => {
      const contexto = document.createElement('canvas').getContext('2d')!;
      const normalizar = (cor: string) => {
        contexto.clearRect(0, 0, 1, 1);
        contexto.fillStyle = cor;
        contexto.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = contexto.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const luz = (canais: number[]) => canais.slice(0, 3).map((canal) => {
        const s = canal / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      }).reduce((soma, canal, indice) => soma + canal * [0.2126, 0.7152, 0.0722][indice], 0);
      const razao = (a: number[], b: number[]) => {
        const [alto, baixo] = [luz(a), luz(b)].sort((x, y) => y - x);
        return (alto + 0.05) / (baixo + 0.05);
      };
      const cartao = normalizar(getComputedStyle(document.querySelector('.todos-card')!).backgroundColor);
      // Fundo real: o do primeiro ancestral com alfa > 0 (a linha em hover, se o elemento não tem fundo próprio).
      let dono: Element | null = node;
      let topo = normalizar(getComputedStyle(node).backgroundColor);
      while (topo[3] === 0 && dono?.closest(linhaSel) && dono !== node.closest(linhaSel)!.parentElement) {
        dono = dono.parentElement;
        if (dono) topo = normalizar(getComputedStyle(dono).backgroundColor);
      }
      // Compõe o fundo do hover sobre o fundo do cartão quando tem alfa < 1.
      const fundo = topo.map((canal, indice) => (indice < 3 ? canal * topo[3] + cartao[indice] * (1 - topo[3]) : 1));
      return { razao: razao(normalizar(getComputedStyle(node).color), fundo), fundo };
    }, linhaSeletor);

    const verificar = async (titulo: string, seletor: string, minimo: number) => {
      const linha = page.locator('ul[aria-label="Tarefas"] > li.todo-item').filter({ hasText: titulo });
      await linha.hover();
      await expect.poll(async () => {
        const medida = await razoes(seletor, 'li.todo-item');
        return medida.razao >= minimo;
      }, { message: `${seletor} em "${titulo}" (mín. ${minimo})` }).toBe(true);
    };
    await verificar('Pendente alta', 'li.todo-item:has(input[aria-label="Pendente alta"])', 4.5);
    await verificar('Concluída baixa', 'li.todo-item:has(input[aria-label="Concluída baixa"])', 4.5);
    await verificar('Pendente alta', 'button[aria-label="Detalhes de Pendente alta"]', 3);
    await verificar('Pendente alta', 'button[aria-label="Excluir Pendente alta"]', 3);
    await verificar('Pendente alta', 'select[aria-label="Importância de Pendente alta"]', 4.5);
    await verificar('Atrasada de ontem', '.todo-overdue-label', 4.5);
  });
});

test.describe('diálogo do cartão', () => {
  test('CA-10: Tab e Shift+Tab nunca saem do diálogo e o quadro atrás fica inerte', async ({ page, request }) => {
    await page.goto(quadroUrl(await criarProjeto(request)));
    const novo = page.getByRole('button', { name: 'Novo cartão' });
    await expect(novo).toBeVisible();
    const centro = (await novo.boundingBox())!;
    await novo.click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();

    // O diálogo nativo deixa o Tab passar pela interface do navegador (activeElement vira o body), mas nunca
    // para o quadro atrás: cada parada é um controle do diálogo ou o body.
    const parada = () => page.evaluate(() => {
      const ativo = document.activeElement;
      if (ativo?.closest('dialog')) return ativo.textContent?.trim() || ativo.tagName;
      return ativo === document.body ? 'body' : `FORA: ${ativo?.tagName}`;
    });
    const visitados = new Set<string>();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const onde = await parada();
      expect(onde, `Tab ${i + 1} foi para o quadro`).not.toMatch(/^FORA/);
      visitados.add(onde);
    }
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await parada(), `Shift+Tab ${i + 1} foi para o quadro`).not.toMatch(/^FORA/);
    }
    expect([...visitados].filter((onde) => ['Salvar', 'Cancelar', 'INPUT', 'TEXTAREA'].includes(onde)).sort()).toEqual(['Cancelar', 'INPUT', 'Salvar', 'TEXTAREA']);
    // O ponto onde estava o botão do quadro agora pertence ao diálogo (ou ao fundo dele), não ao quadro.
    const noQuadro = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.kanban-board, .kanban-toolbar'), [centro.x + centro.width / 2, centro.y + centro.height / 2]);
    expect(noQuadro, 'o quadro recebe o clique').toBe(false);
  });
});
