import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const telasDir = process.env.TELAS_DIR;
test.skip(!telasDir, 'só gera telas com TELAS_DIR');

const tarefas = [
  { id: 1, title: 'Comprar pão', done: false, createdAt: '2026-01-01T12:00:00.000Z' },
  { id: 2, title: 'Pagar a conta de luz', done: true, createdAt: '2026-01-01T12:00:00.000Z' },
];

for (const estado of ['vazia', 'com-tarefas', 'carregando', 'erro'] as const) {
  for (const tema of ['light', 'dark'] as const) {
    for (const dimensao of [
      { nome: 'celular', width: 375, height: 812 },
      { nome: 'desktop', width: 1280, height: 800 },
    ]) {
      test(`${estado}-${tema}-${dimensao.nome}`, async ({ page }) => {
        await page.setViewportSize({ width: dimensao.width, height: dimensao.height });
        await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
        await page.clock.setFixedTime(new Date('2026-01-01T12:00:00.000Z'));
        await page.route('**/api/health', (route) => route.fulfill({ json: { status: 'ok' } }));
        await page.route('**/api/todos', async (route) => {
          if (estado === 'carregando') {
            await new Promise<void>((resolve) => page.once('close', () => resolve()));
          } else if (estado === 'erro') {
            await route.fulfill({ status: 400, json: { message: 'Erro de carga' } });
          } else {
            await route.fulfill({ json: estado === 'vazia' ? [] : tarefas });
          }
        });
        await page.goto('/');
        await expect(page.getByText('API: ok')).toBeVisible();
        if (estado === 'vazia') await expect(page.getByText('Nenhuma tarefa ainda')).toBeVisible();
        if (estado === 'com-tarefas') await expect(page.getByRole('checkbox', { name: 'Pagar a conta de luz' })).toBeChecked();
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
