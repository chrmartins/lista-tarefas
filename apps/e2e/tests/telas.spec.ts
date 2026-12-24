import { expect } from '@playwright/test';
import { test } from './conta.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const telasDir = process.env.TELAS_DIR;
test.skip(!telasDir, 'só gera telas com TELAS_DIR');

const tarefas = [
  { id: 1, title: 'Comprar pão', done: false, createdAt: '2026-01-01T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'alta' },
  { id: 2, title: 'Pagar a conta de luz', done: true, createdAt: '2026-01-01T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' },
  { id: 3, title: 'Ler um livro', done: false, createdAt: '2026-01-01T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'baixa' },
  { id: 4, title: 'Revisar agenda', done: false, createdAt: '2025-12-31T12:00:00.000Z', plannedDate: '2025-12-31', priority: 'media' },
];

for (const visao of ['dia', 'semana', 'mes'] as const) {
for (const estado of ['vazia', 'com-tarefas', 'carregando', 'erro'] as const) {
  for (const tema of ['dark'] as const) {
    for (const dimensao of [
      { nome: 'celular', width: 375, height: 812 },
      { nome: 'desktop', width: 1280, height: 800 },
    ]) {
      const nome = visao === 'dia' ? estado : `${visao}-${estado}`;
      test(`${nome}-${tema}-${dimensao.nome}`, async ({ page }) => {
        await page.setViewportSize({ width: dimensao.width, height: dimensao.height });
        await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
        await page.clock.setFixedTime(new Date('2026-01-01T12:00:00.000Z'));
        await page.route('**/api/health', (route) => route.fulfill({ json: { status: 'ok' } }));
        await page.route((url) => url.pathname === '/api/todos', async (route) => {
          if (estado === 'carregando') {
            await new Promise<void>((resolve) => page.once('close', () => resolve()));
          } else if (estado === 'erro') {
            await route.fulfill({ status: 400, json: { message: 'Erro de carga' } });
          } else {
            const requestUrl = new URL(route.request().url());
            const response = estado === 'vazia'
              ? []
              : requestUrl.searchParams.has('from')
                ? tarefas.filter((tarefa) => tarefa.plannedDate >= requestUrl.searchParams.get('from')! && tarefa.plannedDate <= requestUrl.searchParams.get('to')!)
                : tarefas;
            await route.fulfill({ json: response });
          }
        });
        await page.goto('/');
        await expect(page.getByText('API: ok')).toBeVisible();
        if (visao === 'semana') await page.getByRole('button', { name: 'Semana', exact: true }).click();
        if (visao === 'mes') {
          await page.getByRole('button', { name: 'Mês', exact: true }).click();
          if (estado === 'vazia') await expect(page.getByText('Nenhuma tarefa neste mês.')).toBeVisible();
          if (estado === 'com-tarefas') {
            await expect(page.getByRole('button', { name: /^01\/01\/2026: 3 tarefas, 1 concluída, com tarefa de alta importância pendente/ })).toBeVisible();
          }
          if (estado === 'carregando') await expect(page.getByRole('status', { name: 'Carregando tarefas' })).toBeVisible();
          if (estado === 'erro') await expect(page.getByText('Não foi possível carregar as tarefas.')).toBeVisible();
        }
        if (visao === 'semana' && estado === 'vazia') await expect(page.getByRole('navigation', { name: 'Navegação da semana' })).toBeVisible();
        if (visao === 'semana' && estado === 'com-tarefas') {
          await expect(page.getByRole('region', { name: 'quinta-feira, 01/01/2026' }).getByText('Atrasada desde qua, 31/12/2025')).toBeVisible();
          await expect(page.getByRole('region', { name: 'quarta-feira, 31/12/2025' }).getByRole('checkbox', { name: 'Revisar agenda' })).toBeVisible();
        }
        if (visao === 'semana' && estado === 'carregando') await expect(page.getByRole('status', { name: 'Carregando tarefas' })).toBeVisible();
        if (visao === 'semana' && estado === 'erro') await expect(page.getByText('Não foi possível carregar as tarefas.')).toBeVisible();
        if (visao !== 'dia') {
          if (!telasDir) throw new Error('TELAS_DIR é obrigatório');
          await mkdir(telasDir, { recursive: true });
          await writeFile(join(telasDir, `${nome}-${tema}-${dimensao.nome}.png`), await page.screenshot({ fullPage: true }), { flag: 'wx' });
          return;
        }
        if (estado === 'vazia') await expect(page.getByText('Nenhuma tarefa ainda')).toBeVisible();
        if (estado === 'com-tarefas') {
          await expect(page.getByRole('checkbox', { name: 'Pagar a conta de luz' })).toBeChecked();
          await expect(page.getByRole('combobox', { name: 'Importância de Comprar pão' })).toContainText('Alta');
          await expect(page.getByRole('combobox', { name: 'Importância de Ler um livro' })).toHaveValue('baixa');
          await expect(page.getByRole('checkbox', { name: 'Revisar agenda' })).toBeVisible();
          await expect(page.getByText('Atrasada desde qua, 31/12/2025')).toBeVisible();
        }
        if (estado === 'carregando') await expect(page.getByRole('status', { name: 'Carregando tarefas' })).toBeVisible();
        if (estado === 'erro') await expect(page.getByText('Não foi possível carregar as tarefas.')).toBeVisible();
        if (!telasDir) throw new Error('TELAS_DIR é obrigatório');
        await mkdir(telasDir, { recursive: true });
        const imagem = await page.screenshot({ fullPage: true });
        await writeFile(join(telasDir, `${estado}-${tema}-${dimensao.nome}.png`), imagem, { flag: 'wx' });
      });
    }
  }
}
}

// Painel de detalhes (TESTE-7): fechado, em leitura com descrição longa e sem descrição.
const descricaoLonga = Array.from({ length: 40 }, (_, linha) => `Linha ${linha + 1}: combinar a pauta, revisar os números e anotar o que falta.`).join('\n')
  + '\nGuia completo em https://exemplo.com/guia/de/estudo, depois (https://exemplo.com/outro).\nAtalho <b>não</b> vira negrito.';
const tarefasDetalhes = [
  { id: 11, title: 'Preparar a reunião', done: false, createdAt: '2025-12-20T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'alta', description: descricaoLonga },
  { id: 12, title: 'Responder e-mails', done: false, createdAt: '2025-12-21T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'media' },
  { id: 13, title: 'Regar as plantas', done: true, createdAt: '2025-12-22T12:00:00.000Z', plannedDate: '2026-01-01', priority: 'baixa', description: 'Duas vezes por semana.' },
];

for (const estado of ['detalhes-fechado', 'detalhes-leitura', 'detalhes-sem-descricao'] as const) {
  for (const dimensao of [
    { nome: 'celular', width: 375, height: 812 },
    { nome: 'desktop', width: 1280, height: 800 },
  ]) {
    test(`${estado}-dark-${dimensao.nome}`, async ({ page }) => {
      await page.setViewportSize({ width: dimensao.width, height: dimensao.height });
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.clock.setFixedTime(new Date('2026-01-01T12:00:00.000Z'));
      await page.route('**/api/health', (route) => route.fulfill({ json: { status: 'ok' } }));
      await page.route((url) => url.pathname === '/api/todos', (route) => route.fulfill({ json: tarefasDetalhes }));
      await page.goto('/');
      await expect(page.getByText('API: ok')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Detalhes de Preparar a reunião (com descrição)' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Detalhes de Responder e-mails' })).toBeVisible();
      if (estado === 'detalhes-leitura') {
        await page.getByRole('button', { name: 'Detalhes de Preparar a reunião (com descrição)' }).click();
        await expect(page.getByRole('region', { name: 'Detalhes de Preparar a reunião' })).toBeFocused();
      }
      if (estado === 'detalhes-sem-descricao') {
        await page.getByRole('button', { name: 'Detalhes de Responder e-mails' }).click();
        await expect(page.getByText('Sem descrição.')).toBeVisible();
      }
      if (!telasDir) throw new Error('TELAS_DIR é obrigatório');
      await mkdir(telasDir, { recursive: true });
      await writeFile(join(telasDir, `${estado}-dark-${dimensao.nome}.png`), await page.screenshot({ fullPage: true }), { flag: 'wx' });
    });
  }
}

// Edição no painel (TESTE-7): campos, contador perto do limite, aviso de descartar e erro ao salvar.
for (const estado of ['edicao-campos', 'edicao-contador', 'edicao-descartar', 'edicao-erro'] as const) {
  for (const dimensao of [
    { nome: 'celular', width: 375, height: 812 },
    { nome: 'desktop', width: 1280, height: 800 },
  ]) {
    test(`${estado}-dark-${dimensao.nome}`, async ({ page }) => {
      await page.setViewportSize({ width: dimensao.width, height: dimensao.height });
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.clock.setFixedTime(new Date('2026-01-01T12:00:00.000Z'));
      await page.route('**/api/health', (route) => route.fulfill({ json: { status: 'ok' } }));
      await page.route((url) => url.pathname === '/api/todos', (route) => route.fulfill({ json: tarefasDetalhes }));
      await page.route((url) => url.pathname === '/api/todos/11', (route) => route.fulfill({ status: 500, json: { message: 'falha' } }));
      await page.goto('/');
      await expect(page.getByText('API: ok')).toBeVisible();
      await page.getByRole('button', { name: 'Detalhes de Preparar a reunião (com descrição)' }).click();
      const painel = page.getByRole('region', { name: 'Detalhes de Preparar a reunião' });
      await painel.getByRole('button', { name: 'Editar' }).click();
      await expect(painel.getByLabel('Descrição')).toBeFocused();
      if (estado === 'edicao-contador') {
        await painel.getByLabel('Descrição').fill('a'.repeat(49500));
        await expect(painel.getByText('49.500/50.000')).toBeVisible();
      }
      if (estado === 'edicao-descartar') {
        await painel.getByLabel('Descrição').fill('Preparar a reunião de segunda');
        await page.getByRole('button', { name: 'Detalhes de Preparar a reunião (com descrição)' }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
      }
      if (estado === 'edicao-erro') {
        await painel.getByLabel('Descrição').fill('Preparar a reunião de segunda');
        await painel.getByRole('button', { name: 'Salvar' }).click();
        await expect(painel.getByRole('alert')).toContainText('Não foi possível atualizar a tarefa');
      }
      if (!telasDir) throw new Error('TELAS_DIR é obrigatório');
      await mkdir(telasDir, { recursive: true });
      await writeFile(join(telasDir, `${estado}-dark-${dimensao.nome}.png`), await page.screenshot({ fullPage: true }), { flag: 'wx' });
    });
  }
}
