import { expect, test } from '@playwright/test';
import { contaNova, ipUnico, test as logado } from './conta.js';

test.use({ extraHTTPHeaders: ipUnico() });

for (const rota of ['/', '/tarefas', '/mural', '/kanban', '/kanban/1']) {
  test(`CA-1: sem sessão, ${rota} vai para /entrar lembrando a página`, async ({ page, request }) => {
    // O próprio servidor redireciona (sem montar a página), com endereço relativo: atrás de outro host, continua no app.
    const resposta = await request.get(rota, { maxRedirects: 0 });
    expect(resposta.status()).toBe(307);
    expect(resposta.headers().location).toBe(`/entrar?volta=${encodeURIComponent(rota)}`);

    await page.goto(rota);
    await expect(page).toHaveURL(`/entrar?volta=${encodeURIComponent(rota)}`);
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  });
}

test('CA-2: quem vem de uma página protegida e cria a conta volta para ela', async ({ page }) => {
  const conta = contaNova();
  await page.goto('/mural');
  await page.getByRole('link', { name: 'Criar conta' }).click();
  await expect(page.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
  await page.getByLabel('Nome').fill(conta.nome);
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: true }).fill(conta.senha);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL('/mural');
});

test('CA-6: com um cookie que não vale, o app e /entrar terminam no formulário', async ({ page, context, baseURL }) => {
  for (const rota of ['/', '/entrar', '/kanban']) {
    await context.addCookies([{ name: 'fluxo_sessao', value: 'inventado', url: baseURL! }]);
    await page.goto(rota);
    await expect(page).toHaveURL(/\/entrar\?volta=/);
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    // O 401 apagou o cookie: sem ele o proxy deixa o formulário parado.
    expect(await context.cookies()).toEqual([]);
  }
});

logado('CA-4: logada, /entrar e /cadastro vão para /tarefas', async ({ page }) => {
  for (const rota of ['/entrar', '/cadastro']) {
    await page.goto(rota);
    await expect(page).toHaveURL('/tarefas');
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  }
});

logado('CA-5, CA-6: a sessão encerrada por fora leva a /entrar na próxima chamada', async ({ page, playwright, baseURL, storageState }) => {
  await page.goto('/tarefas');
  const campo = page.getByLabel('Nova tarefa');
  await expect(page.getByRole('button', { name: 'Ana Souza' })).toBeVisible();

  const fora = await playwright.request.newContext({ baseURL, storageState });
  expect((await fora.post('/api/auth/sair')).status()).toBe(204);
  await fora.dispose();

  // Hoje as rotas de dados ainda não exigem sessão: quem recebe o 401 é o "Sair" da própria tela.
  await campo.fill('rascunho');
  await page.getByRole('button', { name: 'Ana Souza' }).click();
  await page.getByRole('menuitem', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL('/entrar?volta=%2Ftarefas');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeEnabled();
});
