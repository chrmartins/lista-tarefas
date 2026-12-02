import { expect, test } from '@playwright/test';
import type { Todo } from '@lista-tarefas/contracts';

/** Testes de aceite da tela (issue #4). Rodam sempre, no CI, junto com a api e o web compilados. */

const VALIDATION_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

// Os dados da api ficam em memória e não há rota de reset. O playwright.config.ts
// usa 1 worker e ordem de declaração, e o caso "lista vazia" é o primeiro: ele
// precisa de uma api recém-iniciada. Os demais não dependem uns dos outros.

test.describe('lista de tarefas (tela)', () => {
  test('lista vazia mostra "Nenhuma tarefa ainda"', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Nenhuma tarefa ainda')).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(0);
  });

  test('adicionar uma tarefa a mostra na lista e limpa o campo', async ({ page }) => {
    await page.goto('/');
    const input = page.getByRole('textbox');

    await input.fill('Comprar pão');
    await page.getByRole('button', { name: 'Adicionar' }).click();

    await expect(page.getByRole('listitem').filter({ hasText: 'Comprar pão' })).toHaveCount(1);
    await expect(input).toHaveValue('');
    await expect(page.getByText('Nenhuma tarefa ainda')).toBeHidden();
  });

  test('cria e conclui tarefa que aparece em Concluídas e não em Pendentes', async ({ page }) => {
    const title = `Concluir ${Date.now()}`;
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Nova tarefa' }).fill(title);
    await page.getByRole('button', { name: 'Adicionar' }).click();
    const checkbox = page.getByRole('checkbox', { name: title });
    await expect(checkbox).not.toBeChecked();
    const patched = page.waitForResponse(
      (response) => response.request().method() === 'PATCH' && /\/api\/todos\/\d+$/.test(new URL(response.url()).pathname),
    );
    await checkbox.click();
    expect((await patched).status()).toBe(200);
    await expect(checkbox).toBeChecked();
    await page.getByRole('button', { name: 'Concluídas' }).click();
    await expect(checkbox).toBeChecked();
    await page.getByRole('button', { name: 'Pendentes' }).click();
    await expect(checkbox).toHaveCount(0);
  });

  test('enviar só espaços mostra o erro da API e não muda a lista', async ({ page, request }) => {
    await page.goto('/');
    const items = page.getByRole('listitem');
    // Estado de partida lido da própria api; espera a tela refletir isso antes de agir.
    const before = ((await (await request.get('/api/todos')).json()) as Todo[]).length;
    await expect(items).toHaveCount(before);

    await page.getByRole('textbox').fill('   ');
    const responsePromise = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/todos' &&
        response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Adicionar' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(400);
    const error = (await response.json()) as { message: string };
    expect(error.message).toBe(VALIDATION_MESSAGE);
    await expect(page.getByText(error.message)).toBeVisible();
    await expect(items).toHaveCount(before);
    const todos = (await (await request.get('/api/todos')).json()) as Todo[];
    expect(todos).toHaveLength(before);
  });

  test('o botão "Adicionar" fica desabilitado enquanto a requisição está em andamento', async ({
    page,
  }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Adicionar' });

    // Segura o POST até liberarmos: sem sleep, o estado "em andamento" é determinístico.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let postSeen!: () => void;
    const posted = new Promise<void>((resolve) => {
      postSeen = resolve;
    });
    await page.route('**/api/todos', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      postSeen();
      await gate;
      return route.continue();
    });

    await page.getByRole('textbox').fill('Estudar Playwright');
    await expect(button).toBeEnabled();
    await button.click();
    await posted;

    await expect(button).toBeDisabled();

    release();
    await expect(page.getByRole('listitem').filter({ hasText: 'Estudar Playwright' })).toHaveCount(1);
    await expect(button).toBeEnabled();
  });

  // #22: o GET inicial é segurado só na *resposta* (o servidor já respondeu, a resposta chega
  // ao navegador depois), sem sleep: o teste libera o GET quando o POST já terminou.
  test('tarefa adicionada durante o carregamento inicial continua na lista depois do GET (#22)', async ({
    page,
    request,
  }) => {
    const title = `Corrida ${Date.now()}`;
    const before = ((await (await request.get('/api/todos')).json()) as Todo[]).length;

    let releaseGet!: () => void;
    const getGate = new Promise<void>((resolve) => {
      releaseGet = resolve;
    });
    await page.route('**/api/todos', async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const response = await route.fetch(); // snapshot da lista ANTES do POST
      await getGate;
      return route.fulfill({ response });
    });

    await page.goto('/');
    await expect(page.getByText('Carregando tarefas…')).toBeVisible();

    await page.getByRole('textbox').fill(title);
    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/todos' && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Adicionar' }).click();
    expect((await created).status()).toBe(201);
    await expect(page.getByRole('listitem').filter({ hasText: title })).toHaveCount(1);
    await expect(page.getByText('Carregando tarefas…')).toBeVisible();

    releaseGet();

    await expect(page.getByText('Carregando tarefas…')).toBeHidden();
    // a tarefa nova continua, uma vez só, junto com as que vieram do servidor
    await expect(page.getByRole('listitem').filter({ hasText: title })).toHaveCount(1);
    await expect(page.getByRole('listitem')).toHaveCount(before + 1);
  });
});
