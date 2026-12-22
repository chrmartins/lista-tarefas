import { expect } from '@playwright/test';
import { test } from './conta.js';
import { abrirMenu } from './menus.js';

// A jornada de quem usa a lista, passo a passo, como um QA testaria na tela.
// Roda contra a API real. Os títulos levam um sufixo único, então a jornada
// passa mesmo com tarefas de execuções anteriores na API (que guarda em memória).
// Para assistir em câmera lenta: pnpm test:qa

test.describe('jornada da lista de tarefas', () => {
  test('QA: cria pelo Enter e pelo botão, conclui, filtra, reabre, valida o campo e limpa as concluídas', async ({ page }) => {
    const sufixo = Date.now();
    const primeira = `Comprar pão ${sufixo}`;
    const segunda = `Pagar a conta de luz ${sufixo}`;
    const terceira = `Regar as plantas ${sufixo}`;

    const campo = page.getByRole('textbox', { name: 'Nova tarefa' });
    const tarefas = page.getByRole('list', { name: 'Tarefas' }).getByRole('listitem');
    const tarefa = (titulo: string) => tarefas.filter({ hasText: titulo });
    // Os filtros ficam no menu Filtros: abre o menu (se fechado) e devolve o botão.
    const filtro = async (nome: string) => {
      await abrirMenu(page, 'Filtros');
      return page.getByRole('group', { name: 'Filtrar tarefas' }).getByRole('button', { name: nome });
    };

    await test.step('abre a aplicação', async () => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Fluxo' })).toBeVisible();
      await expect(page.getByText('API: ok')).toBeVisible();
    });

    await test.step('digita a primeira tarefa e aperta Enter', async () => {
      await campo.click();
      await campo.pressSequentially(primeira, { delay: 60 });
      await campo.press('Enter');
    });

    await test.step('a tarefa aparece no fim da lista e o campo fica vazio', async () => {
      await expect(tarefas.last()).toContainText(primeira);
      await expect(campo).toHaveValue('');
    });

    await test.step('a linha não tem fundo azul e as ações continuam à vista', async () => {
      await expect(tarefa(primeira)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(tarefa(primeira).getByRole('button', { name: `Detalhes de ${primeira}` })).toBeVisible();
      await expect(tarefa(primeira).getByRole('button', { name: `Excluir ${primeira}` })).toBeVisible();
    });

    await test.step('digita a segunda tarefa e clica em Adicionar', async () => {
      await campo.pressSequentially(segunda, { delay: 60 });
      await page.getByRole('button', { name: 'Adicionar' }).click();
      await expect(tarefas.last()).toContainText(segunda);
    });

    await test.step('marca a primeira como concluída: fica ticada e riscada', async () => {
      const caixa = page.getByRole('checkbox', { name: primeira });
      await caixa.click();
      await expect(caixa).toBeChecked();
      await expect(tarefa(primeira)).toHaveClass(/is-done/);
    });

    await test.step('filtra Pendentes: só a segunda aparece', async () => {
      await (await filtro('Pendentes')).click();
      await expect(await filtro('Pendentes')).toHaveAttribute('aria-pressed', 'true');
      await expect(tarefa(segunda)).toBeVisible();
      await expect(tarefa(primeira)).toHaveCount(0);
    });

    await test.step('filtra Concluídas: só a primeira aparece, ticada', async () => {
      await (await filtro('Concluídas')).click();
      await expect(tarefa(primeira)).toBeVisible();
      await expect(page.getByRole('checkbox', { name: primeira })).toBeChecked();
      await expect(tarefa(segunda)).toHaveCount(0);
    });

    await test.step('desmarca a primeira: ela volta a pendente e sai de Concluídas', async () => {
      await page.getByRole('checkbox', { name: primeira }).click();
      await expect(tarefa(primeira)).toHaveCount(0);
    });

    await test.step('volta para Todas: as duas pendentes, na ordem em que foram criadas', async () => {
      await (await filtro('Todas')).click();
      await expect(page.getByRole('checkbox', { name: primeira })).not.toBeChecked();
      await expect(page.getByRole('checkbox', { name: segunda })).not.toBeChecked();
      const textos = await tarefas.allTextContents();
      const posicao = (titulo: string) => textos.findIndex((texto) => texto.includes(titulo));
      expect(posicao(primeira)).toBeLessThan(posicao(segunda));
    });

    await test.step('tenta adicionar só espaços: aparece o erro e nada é criado', async () => {
      const antes = await tarefas.count();
      await campo.pressSequentially('   ', { delay: 60 });
      await campo.press('Enter');
      await expect(page.getByRole('alert').filter({ hasText: 'title é obrigatório' })).toBeVisible();
      await expect(tarefas).toHaveCount(antes);
    });

    await test.step('cria uma terceira tarefa e conclui as duas primeiras', async () => {
      await campo.fill('');
      await campo.pressSequentially(terceira, { delay: 60 });
      await campo.press('Enter');
      await expect(tarefa(terceira)).toBeVisible();
      for (const titulo of [primeira, segunda]) {
        const caixa = page.getByRole('checkbox', { name: titulo });
        await caixa.click();
        await expect(caixa).toBeChecked();
      }
    });

    await test.step('limpa as concluídas e confirma', async () => {
      await page.getByRole('button', { name: 'Limpar concluídas' }).click();
      await expect(page.getByText('Limpar 2 tarefas concluídas?')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cancelar' })).toBeFocused();
      await page.getByRole('button', { name: 'Limpar', exact: true }).click();
    });

    await test.step('o aviso diz quantas saíram e ficam só as pendentes', async () => {
      await expect(page.getByRole('status').filter({ hasText: '2 tarefas concluídas removidas.' })).toBeVisible();
      await expect(tarefa(primeira)).toHaveCount(0);
      await expect(tarefa(segunda)).toHaveCount(0);
      await expect(tarefa(terceira)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Limpar concluídas' })).toHaveCount(0);
      await expect(campo).toBeFocused();
    });

    await test.step('recarrega a página e só a pendente continua', async () => {
      await page.reload();
      await expect(tarefa(terceira)).toBeVisible();
      await expect(tarefas).toHaveCount(1);
      await expect(page.getByRole('button', { name: 'Limpar concluídas' })).toHaveCount(0);
    });
  });
});
