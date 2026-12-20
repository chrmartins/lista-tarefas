import { expect, test } from '@playwright/test';
import { contaNova, ipUnico } from './conta.js';

test.use({ extraHTTPHeaders: ipUnico() });

test('Jornada: conta', async ({ page }) => {
  const conta = contaNova();
  const tarefa = `Primeira tarefa ${Date.now()}`;
  const projeto = `Projeto da primeira ${Date.now()}`;
  const recado = `Recado da primeira ${Date.now()}`;
  let projetoId = 0;

  await test.step('CA-2: cria a conta com Enter e cai em /tarefas, já logada', async () => {
    await page.goto('/cadastro');
    await expect(page.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
    await page.getByLabel('Nome').pressSequentially(conta.nome, { delay: 20 });
    await page.getByLabel('E-mail').pressSequentially(conta.email);
    await page.getByLabel('Senha', { exact: true }).pressSequentially(conta.senha);
    await page.getByLabel('Senha', { exact: true }).press('Enter');
    await expect(page).toHaveURL(/\/tarefas$/);
    const eu = await page.request.get('/api/auth/eu');
    expect(eu.status()).toBe(200);
    expect(await eu.json()).toMatchObject({ nome: conta.nome, email: conta.email });
  });

  await test.step('cria a primeira tarefa', async () => {
    const campo = page.getByLabel('Nova tarefa');
    await campo.pressSequentially(tarefa, { delay: 20 });
    await campo.press('Enter');
    await expect(page.getByRole('listitem').filter({ hasText: tarefa })).toBeVisible();
  });

  await test.step('cria um projeto e um recado, e os vê no Kanban e no Mural', async () => {
    const criado = await page.request.post('/api/kanban/boards', { data: { name: projeto } });
    expect(criado.status()).toBe(201);
    projetoId = ((await criado.json()) as { id: number }).id;
    expect((await page.request.post('/api/notes', { data: { text: recado, x: 2, y: 2 } })).status()).toBe(201);
    await page.goto(`/kanban/${projetoId}`);
    await expect(page.getByRole('heading', { name: projeto })).toBeVisible();
    await page.goto('/mural');
    await expect(page.getByRole('article', { name: recado })).toBeVisible();
    await page.goto('/tarefas');
  });

  await test.step('CA-7: recarrega a página e continua logada', async () => {
    await page.reload();
    await expect(page.getByRole('listitem').filter({ hasText: tarefa })).toBeVisible();
    await expect(page.getByRole('button', { name: conta.nome })).toBeVisible();
  });

  await test.step('CA-9: passa pelo Mural, sai pelo menu e o "voltar" não mostra os dados', async () => {
    await page.goto('/mural');
    await page.goto('/tarefas');
    await page.getByRole('button', { name: conta.nome }).click();
    await expect(page.getByText(/^Grátis até \d{2}\/\d{2}$/)).toBeVisible();
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await expect(page).toHaveURL(/\/entrar$/);
    expect((await page.request.get('/api/auth/eu')).status()).toBe(401);
    await page.goBack();
    await expect(page).toHaveURL(/\/entrar/);
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByText(tarefa)).toHaveCount(0);
  });

  await test.step('CA-2: pede o Mural, passa pelo cadastro e volta, entra e cai no Mural', async () => {
    await page.goto('/mural');
    await expect(page).toHaveURL(/\/entrar\?volta=%2Fmural$/);
    await page.getByRole('link', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL(/\/cadastro\?volta=%2Fmural$/);
    await page.getByRole('link', { name: 'Já tenho conta' }).click();
    await expect(page).toHaveURL(/\/entrar\?volta=%2Fmural$/);
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    await page.getByLabel('E-mail').pressSequentially(conta.email);
    await page.getByLabel('Senha', { exact: true }).pressSequentially(conta.senha);
    await page.getByLabel('Senha', { exact: true }).press('Enter');
    await expect(page).toHaveURL(/\/mural$/);
  });

  await test.step('vê a tarefa em Tarefas', async () => {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Tarefas' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: tarefa })).toBeVisible();
  });

  await test.step('CA-9: sai, cria a segunda conta e, no Dia, não acha a tarefa da primeira nem pela busca', async () => {
    const outra = contaNova();
    await page.getByRole('button', { name: conta.nome }).click();
    await page.getByRole('button', { name: 'Sair', exact: true }).click();
    await expect(page).toHaveURL(/\/entrar$/);
    await page.getByRole('link', { name: 'Criar conta' }).click();
    await expect(page.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
    await page.getByLabel('Nome').fill(outra.nome);
    await page.getByLabel('E-mail').fill(outra.email);
    await page.getByLabel('Senha', { exact: true }).fill(outra.senha);
    await page.getByLabel('Senha', { exact: true }).press('Enter');
    await expect(page).toHaveURL(/\/tarefas$/);
    // Uma tarefa dela na tela prova que a lista já carregou.
    const dela = `Tarefa da segunda conta ${Date.now()}`;
    await page.getByLabel('Nova tarefa').fill(dela);
    await page.getByLabel('Nova tarefa').press('Enter');
    await expect(page.getByRole('listitem').filter({ hasText: dela })).toBeVisible();
    await expect(page.getByText(tarefa)).toHaveCount(0);
    await page.getByLabel('Buscar tarefas').pressSequentially(tarefa, { delay: 20 });
    await expect(page.getByText(`Nenhuma tarefa encontrada para «${tarefa}»`)).toBeVisible();
  });

  await test.step('CA-9: a segunda conta vê o Kanban e o Mural vazios, e o projeto alheio não existe para ela', async () => {
    const menu = page.getByRole('navigation', { name: 'Principal' });
    await menu.getByRole('link', { name: 'Kanban' }).click();
    await expect(page.getByText('Crie seu primeiro projeto')).toBeVisible();
    await menu.getByRole('link', { name: 'Mural' }).click();
    await expect(page.getByText('Nenhum recado ainda')).toBeVisible();
    await expect(page.getByText(recado)).toHaveCount(0);
    await page.goto(`/kanban/${projetoId}`);
    await expect(page.getByRole('heading', { name: 'Projeto não encontrado' })).toBeVisible();
    await expect(page.getByText(projeto)).toHaveCount(0);
  });
});
