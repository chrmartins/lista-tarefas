import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';

/** Muda o dia aberto pelo campo "Data planejada", que abre o dia escolhido. */
async function mudarDia(page: Page, offset: number) {
  const campo = page.getByLabel('Data planejada');
  const [ano, mes, dia] = (await campo.inputValue()).split('-').map(Number);
  const data = new Date(ano, mes - 1, dia + offset);
  await campo.fill(`${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`);
}

test('CA-1: navega no Dia, cria e altera a importância (CA-2, CA-3)', async ({ page }) => {
  const titulo = `Agenda ${randomUUID()}`;
  const campo = page.getByRole('textbox', { name: 'Nova tarefa' });
  const nav = page.getByRole('navigation', { name: 'Navegação do dia' });

  await test.step('abre a agenda de hoje', async () => {
    await page.goto('/');
    await expect(page.getByText('API: ok')).toBeVisible();
    await expect(nav.locator('time')).toBeVisible();
  });

  await test.step('avança para o próximo dia e confere a data de criação', async () => {
    const anterior = await nav.locator('time').getAttribute('datetime');
    await mudarDia(page, 1);
    await expect(nav.locator('time')).not.toHaveAttribute('datetime', anterior!);
    const atual = await nav.locator('time').getAttribute('datetime');
    await expect(page.getByLabel('Data planejada')).toHaveValue(atual!);
  });

  await test.step('digita a tarefa e escolhe importância alta', async () => {
    await campo.pressSequentially(titulo, { delay: 60 });
    await page.getByLabel('Importância', { exact: true }).selectOption('alta');
    await campo.press('Enter');
    await expect(page.getByRole('checkbox', { name: titulo })).toBeVisible();
    await expect(page.getByRole('combobox', { name: `Importância de ${titulo}` })).toHaveValue('alta');
  });

  await test.step('altera a importância e vê a confirmação', async () => {
    const importancia = page.getByRole('combobox', { name: `Importância de ${titulo}` });
    await importancia.selectOption('baixa');
    await expect(importancia).toHaveValue('baixa');
  });

  await test.step('vê a faixa com sete dias e o dia aberto destacado', async () => {
    const dias = page.getByRole('group', { name: 'Faixa de dias' }).getByRole('button');
    await expect(dias).toHaveCount(7);
    await expect(dias.and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
    await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toHaveAttribute('placeholder', /^O que você vai fazer (na|no) /);
  });

  await test.step('clica noutro dia da faixa e abre esse dia', async () => {
    const dias = page.getByRole('group', { name: 'Faixa de dias' }).getByRole('button');
    const aberto = dias.and(page.locator('[aria-pressed="true"]'));
    const nome = (await dias.and(page.locator('[aria-pressed="false"]')).first().getAttribute('aria-label'))!;
    const outro = page.getByRole('group', { name: 'Faixa de dias' }).getByRole('button', { name: nome, exact: true });
    await outro.click();
    await expect(aberto).toHaveCount(1);
    await expect(outro).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Data planejada')).toHaveValue((await nav.locator('time').getAttribute('datetime'))!);
  });

  await test.step('volta a hoje e ao dia da tarefa', async () => {
    await nav.getByRole('button', { name: 'Hoje' }).click();
    await expect(page.getByRole('checkbox', { name: titulo })).toHaveCount(0);
    await mudarDia(page, 1);
    await expect(page.getByRole('checkbox', { name: titulo })).toBeVisible();
  });

  const atrasada = `Atrasada ${randomUUID()}`;
  let dataOriginal = '';

  await test.step('cria uma tarefa ontem e reconhece o marcador ao voltar para hoje', async () => {
    await nav.getByRole('button', { name: 'Hoje' }).click();
    await mudarDia(page, -1);
    dataOriginal = (await nav.locator('time').getAttribute('datetime'))!;
    await campo.pressSequentially(atrasada, { delay: 60 });
    await campo.press('Enter');
    await expect(page.getByRole('checkbox', { name: atrasada })).toBeVisible();
    await nav.getByRole('button', { name: 'Hoje' }).click();
    const item = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: atrasada }) });
    await expect(item.getByText(`Atrasada desde ${dataOriginal.split('-').reverse().join('/')}`)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: atrasada })).toBeVisible();
  });

  await test.step('abre a data original e confirma que a tarefa continua pendente sem marcador', async () => {
    await mudarDia(page, -1);
    await expect(nav.locator('time')).toHaveAttribute('datetime', dataOriginal);
    await expect(page.getByRole('checkbox', { name: atrasada })).not.toBeChecked();
    await expect(page.getByText(/^Atrasada desde/)).toHaveCount(0);
  });

  await test.step('conclui a atrasada em hoje e confere a conclusão na data original', async () => {
    await nav.getByRole('button', { name: 'Hoje' }).click();
    const atrasadaHoje = page.getByRole('checkbox', { name: atrasada });
    await expect(atrasadaHoje).toBeVisible();
    await atrasadaHoje.click();
    await expect(atrasadaHoje).toHaveCount(0);
    await mudarDia(page, -1);
    await expect(page.getByRole('checkbox', { name: atrasada })).toBeChecked();
  });
  await test.step('abre a Semana e vê a atrasada marcada na coluna de hoje', async () => {
    const pendente = `Semana ${randomUUID()}`;
    await nav.getByRole('button', { name: 'Hoje' }).click();
    await mudarDia(page, -1);
    const original = (await nav.locator('time').getAttribute('datetime'))!;
    await campo.pressSequentially(pendente, { delay: 60 });
    await campo.press('Enter');
    await expect(page.getByRole('checkbox', { name: pendente })).toBeVisible();
    await nav.getByRole('button', { name: 'Hoje' }).click();
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    await expect(page.locator('.week-day')).toHaveCount(7);
    const hoje = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: pendente }) }).filter({ hasText: 'Atrasada desde' });
    await expect(hoje).toHaveCount(1);
    await expect(hoje.getByText(`Atrasada desde ${original.split('-').reverse().join('/')}`)).toBeVisible();
  });

  await test.step('navega para a próxima semana e volta com Esta semana', async () => {
    const semana = page.getByRole('navigation', { name: 'Navegação da semana' });
    await semana.getByRole('button', { name: 'Próxima semana' }).click();
    await expect(page.locator('.week-day')).toHaveCount(7);
    await expect(page.getByRole('checkbox', { name: atrasada })).toHaveCount(0);
    await semana.getByRole('button', { name: 'Esta semana' }).click();
    await expect(page.locator('.week-day')).toHaveCount(7);
  });

  await test.step('abre o Mês, seleciona hoje e confirma a visão Dia', async () => {
    await page.getByRole('button', { name: 'Mês', exact: true }).click();
    const mes = page.getByRole('navigation', { name: 'Navegação do mês' });
    await expect(mes).toBeVisible();
    await expect(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Mês')).toHaveValue(/^\d{2}$/);
    await expect(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Ano')).toHaveValue(/^\d{4}$/);
    const hoje = page.locator('.month-day[data-today]');
    await expect(hoje).toBeVisible();
    await hoje.click();
    await expect(page.getByRole('navigation', { name: 'Navegação do dia' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dia', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
});
