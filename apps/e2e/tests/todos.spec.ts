import { expect, test } from '@playwright/test';
import type { Todo } from '@lista-tarefas/contracts';

/**
 * Testes de aceite da tela (issue #4), escritos ANTES da implementação (#6).
 *
 * MECANISMO: `test.fixme(condição, motivo)` no corpo do `describe` marca todos
 * os testes do bloco como "fixme" (aparecem como pulados no relatório) enquanto
 * `RUN_ACCEPTANCE` não for `1`. Para ver os testes rodando (e falhando até a #5
 * e a #6 entrarem): `pnpm test:acceptance:e2e`.
 *
 * QUEM ENTREGAR A #6: apague a linha `test.fixme(...)` abaixo, no mesmo PR.
 * Os testes passam a rodar no CI e a bloquear o merge.
 */

const VALIDATION_MESSAGE = 'title é obrigatório e deve ter de 1 a 200 caracteres';

// Os dados da api ficam em memória e não há rota de reset. O playwright.config.ts
// usa 1 worker e ordem de declaração, e o caso "lista vazia" é o primeiro: ele
// precisa de uma api recém-iniciada. Os demais não dependem uns dos outros.

test.describe('lista de tarefas (tela)', () => {
  test.fixme(
    process.env.RUN_ACCEPTANCE !== '1',
    'Aceite da #4 pendente: depende da API de tarefas (#5) e da tela (#6). Remover esta linha na #6.',
  );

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
});
