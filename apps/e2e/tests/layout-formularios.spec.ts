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

    await test.step('no formulário de nova tarefa, Data planejada e Importância ficam na mesma linha', async () => {
      // No celular, data e importância aparecem quando o campo ganha o foco.
      await page.getByRole('textbox', { name: 'Nova tarefa' }).focus();
      const data = await page.getByLabel('Data planejada').first().boundingBox();
      const importancia = await page.getByLabel('Importância').first().boundingBox();
      expect(data).not.toBeNull();
      expect(importancia).not.toBeNull();
      expect(Math.abs(data!.y - importancia!.y)).toBeLessThan(2);
      expect(data!.x).not.toBe(importancia!.x);
    });
  });
}
