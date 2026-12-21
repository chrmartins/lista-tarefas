import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { test } from './conta.js';

// Layout dos campos (medido pela caixa, não pelo estilo): os campos do painel de edição não
// crescem em altura e, no formulário de nova tarefa, data e importância ficam na mesma linha.

for (const largura of [1280, 375]) {
  test(`CA-10: campos do formulário e da edição mantêm o layout em ${largura} px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    const titulo = `Layout ${randomUUID()}`;
    await page.goto('/');
    // A data de hoje entra depois da hidratação: espera ela existir antes de lê-la.
    const dia = page.getByRole('navigation', { name: 'Navegação do dia' }).locator('time');
    await expect(dia).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    const hoje = (await dia.getAttribute('datetime'))!;
    const resposta = await page.request.post('/api/todos', { data: { title: titulo, plannedDate: hoje } });
    expect(resposta.ok()).toBeTruthy();
    await page.reload();

    await test.step('no painel de edição, Título e Data planejada têm altura normal', async () => {
      await page.getByRole('button', { name: new RegExp(`^Detalhes de ${titulo}`) }).click();
      const painel = page.getByRole('region', { name: `Detalhes de ${titulo}` });
      await painel.getByRole('button', { name: 'Editar' }).click();
      for (const nome of ['Título', 'Data planejada']) {
        const caixa = await painel.getByLabel(nome).boundingBox();
        expect(caixa, nome).not.toBeNull();
        expect(caixa!.height, nome).toBeLessThan(60);
      }
      await painel.getByRole('button', { name: 'Cancelar' }).click();
    });

    await test.step('no formulário de nova tarefa, Data planejada e Importância ficam na mesma linha', async () => {
      const data = await page.getByLabel('Data planejada').first().boundingBox();
      const importancia = await page.getByLabel('Importância').first().boundingBox();
      expect(data).not.toBeNull();
      expect(importancia).not.toBeNull();
      expect(Math.abs(data!.y - importancia!.y)).toBeLessThan(2);
      expect(data!.x).not.toBe(importancia!.x);
    });
  });
}
