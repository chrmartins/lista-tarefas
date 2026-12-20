import { expect } from '@playwright/test';
import { test } from './conta.js';
import { abrirMenu } from './menus.js';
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
    await abrirMenu(page, 'Mês e ano');
    await expect(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Mês')).toHaveValue(/^\d{2}$/);
    await expect(page.getByRole('group', { name: 'Mês e ano' }).getByLabel('Ano')).toHaveValue(/^\d{4}$/);
    const hoje = page.locator('.month-day[data-today]');
    await expect(hoje).toBeVisible();
    await hoje.click();
    await expect(page.getByRole('navigation', { name: 'Navegação do dia' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dia', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
  const detalhada = `Detalhes ${randomUUID()}`;
  const linha = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: detalhada }) });
  const botaoDetalhes = page.getByRole('button', { name: `Detalhes de ${detalhada} (com descrição)` });
  const painel = page.getByRole('region', { name: `Detalhes de ${detalhada}` });

  await test.step('cria uma tarefa com descrição pela API e vê "(com descrição)" no botão', async () => {
    const hoje = (await nav.locator('time').getAttribute('datetime'))!;
    const resposta = await page.request.post('/api/todos', {
      data: { title: detalhada, plannedDate: hoje, description: 'Primeira linha\nVeja https://exemplo.com/guia.' },
    });
    expect(resposta.ok()).toBeTruthy();
    await page.reload();
    await expect(botaoDetalhes).toBeVisible();
    await expect(botaoDetalhes).toHaveAttribute('aria-expanded', 'false');
  });

  await test.step('abre os detalhes pelo teclado e vê o link seguro', async () => {
    await botaoDetalhes.focus();
    await page.keyboard.press('Enter');
    await expect(botaoDetalhes).toHaveAttribute('aria-expanded', 'true');
    await expect(painel).toBeFocused();
    const link = painel.getByRole('link', { name: 'https://exemplo.com/guia' });
    await expect(link).toHaveAttribute('href', 'https://exemplo.com/guia');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  await test.step('fecha com Espaço e o foco volta ao botão', async () => {
    await botaoDetalhes.focus();
    await page.keyboard.press('Space');
    await expect(botaoDetalhes).toHaveAttribute('aria-expanded', 'false');
    await expect(painel).toHaveCount(0);
    await expect(botaoDetalhes).toBeFocused();
  });

  await test.step('abre pelo título e fecha de novo', async () => {
    await linha.click({ position: { x: 60, y: 6 } });
    await expect(painel).toBeVisible();
    await linha.click({ position: { x: 60, y: 6 } });
    await expect(painel).toHaveCount(0);
  });

  await test.step('na Semana, Detalhes volta ao Dia com o painel aberto', async () => {
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    await expect(page.locator('.week-day')).toHaveCount(7);
    await expect(painel).toHaveCount(0);
    await botaoDetalhes.click();
    await expect(page.getByRole('navigation', { name: 'Navegação do dia' })).toBeVisible();
    await expect(painel).toBeVisible();
    await expect(painel).toBeFocused();
  });

  await test.step('edita a descrição com link e quebra de linha, salva e vê o link clicável', async () => {
    await painel.getByRole('button', { name: 'Editar' }).click();
    await expect(painel.getByLabel('Título')).toBeFocused();
    await painel.getByLabel('Descrição').fill('Linha nova\nGuia em https://exemplo.com/editado.');
    await painel.getByRole('button', { name: 'Salvar' }).click();
    await expect(painel.getByRole('button', { name: 'Editar' })).toBeVisible();
    await expect(painel).toBeFocused();
    await expect(painel.getByRole('link', { name: 'https://exemplo.com/editado' })).toHaveAttribute('href', 'https://exemplo.com/editado');
  });

  await test.step('recarrega a página e a descrição persiste', async () => {
    await page.reload();
    await page.getByRole('button', { name: `Detalhes de ${detalhada} (com descrição)` }).click();
    await expect(painel.getByRole('link', { name: 'https://exemplo.com/editado' })).toBeVisible();
    await expect(painel).toContainText('Linha nova');
  });

  await test.step('edita e tenta fechar: o aviso de descartar aparece e Continuar editando mantém o texto', async () => {
    await painel.getByRole('button', { name: 'Editar' }).click();
    await painel.getByLabel('Título').fill(`${detalhada} rascunho`);
    await botaoDetalhes.click();
    await expect(painel.getByRole('alertdialog')).toContainText('Descartar alterações?');
    await expect(painel.getByRole('button', { name: 'Continuar editando' })).toBeFocused();
    await painel.getByRole('button', { name: 'Continuar editando' }).click();
    await expect(painel.getByLabel('Título')).toHaveValue(`${detalhada} rascunho`);
    await botaoDetalhes.click();
    await painel.getByRole('button', { name: 'Descartar' }).click();
    await expect(painel).toHaveCount(0);
    await expect(botaoDetalhes).toBeFocused();
  });

  await test.step('muda a data ao salvar e o painel segue a tarefa no novo dia', async () => {
    await botaoDetalhes.click();
    await painel.getByRole('button', { name: 'Editar' }).click();
    const antes = (await nav.locator('time').getAttribute('datetime'))!;
    const [ano, mes, dia] = antes.split('-').map(Number);
    const proximo = new Date(ano, mes - 1, dia + 1);
    const novo = `${proximo.getFullYear()}-${String(proximo.getMonth() + 1).padStart(2, '0')}-${String(proximo.getDate()).padStart(2, '0')}`;
    await painel.getByLabel('Data planejada').fill(novo);
    await painel.getByRole('button', { name: 'Salvar' }).click();
    await expect(nav.locator('time')).toHaveAttribute('datetime', novo);
    await expect(painel).toBeVisible();
    await expect(painel).toBeFocused();
    await expect(painel.getByRole('button', { name: 'Editar' })).toBeVisible();
    await mudarDia(page, -1);
    await expect(nav.locator('time')).toHaveAttribute('datetime', antes);
    await expect(page.getByRole('checkbox', { name: detalhada })).toHaveCount(0);
  });

  const confirmacao = page.getByRole('alertdialog', { name: 'Excluir esta tarefa?' });

  await test.step('com Detalhes aberto, clica na lixeira: a confirmação aparece no rodapé do painel', async () => {
    await mudarDia(page, 1);
    await expect(page.getByRole('checkbox', { name: detalhada })).toBeVisible();
    // O painel desta tarefa pode continuar aberto desde a edição: só abre se ainda estiver fechado.
    const abrir = page.getByRole('button', { name: new RegExp(`^Detalhes de ${detalhada}`) });
    if ((await abrir.getAttribute('aria-expanded')) !== 'true') await abrir.click();
    await page.getByRole('button', { name: `Excluir ${detalhada}` }).click();
    await expect(painel.getByRole('alertdialog', { name: 'Excluir esta tarefa?' })).toBeVisible();
    await expect(confirmacao).toHaveCount(1);
    await expect(confirmacao.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  });

  await test.step('cancela e a tarefa continua', async () => {
    await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(confirmacao).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: detalhada })).toBeVisible();
  });

  await test.step('confirma: a tarefa some e o aviso aparece', async () => {
    await page.getByRole('button', { name: `Excluir ${detalhada}` }).click();
    await confirmacao.getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByRole('checkbox', { name: detalhada })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Tarefa excluída.' })).toBeVisible();
    await expect(page.getByLabel('Nova tarefa')).toBeFocused();
  });

  await test.step('recarrega e a tarefa continua excluída', async () => {
    await page.reload();
    await expect(page.getByRole('list', { name: 'Tarefas' }).or(page.getByText('Nenhuma tarefa ainda')).first()).toBeVisible();
    await expect(page.getByRole('checkbox', { name: detalhada })).toHaveCount(0);
  });

  await test.step('exclui pela lixeira da linha', async () => {
    const pelaLinha = `Lixeira ${randomUUID()}`;
    const dia = (await nav.locator('time').getAttribute('datetime'))!;
    expect((await page.request.post('/api/todos', { data: { title: pelaLinha, plannedDate: dia } })).ok()).toBeTruthy();
    await page.reload();
    const linhaLixeira = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: pelaLinha }) });
    await page.getByRole('button', { name: `Excluir ${pelaLinha}` }).click();
    await expect(linhaLixeira.getByRole('alertdialog', { name: 'Excluir esta tarefa?' })).toBeVisible();
    const [caixaLinha, caixaCancelar] = await Promise.all([
      linhaLixeira.boundingBox(),
      confirmacao.getByRole('button', { name: 'Cancelar' }).boundingBox(),
    ]);
    expect(caixaCancelar!.x + caixaCancelar!.width).toBeGreaterThan(caixaLinha!.x + caixaLinha!.width / 2);
    await confirmacao.getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByRole('checkbox', { name: pelaLinha })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Tarefa excluída.' })).toBeVisible();
  });

  const desfeita = `Revertida ${randomUUID()}`;
  await test.step('exclui pela lixeira e o aviso mostra Desfazer', async () => {
    const dia = (await nav.locator('time').getAttribute('datetime'))!;
    expect((await page.request.post('/api/todos', { data: { title: desfeita, plannedDate: dia } })).ok()).toBeTruthy();
    await page.reload();
    await page.getByRole('button', { name: `Excluir ${desfeita}` }).click();
    await confirmacao.getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByRole('checkbox', { name: desfeita })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Tarefa excluída.' }).getByRole('button', { name: 'Desfazer', exact: true })).toBeVisible();
  });

  await test.step('desfaz: a tarefa volta, aparece "Tarefa restaurada." e o foco está na tarefa', async () => {
    await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: desfeita })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Tarefa restaurada.' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: desfeita })).toBeFocused();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: desfeita })).toBeVisible();
  });

  await test.step('exclui de novo e, ao recarregar, o aviso e o Desfazer somem e a tarefa continua excluída', async () => {
    await page.getByRole('button', { name: `Excluir ${desfeita}` }).click();
    await confirmacao.getByRole('button', { name: 'Excluir' }).click();
    await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('list', { name: 'Tarefas' }).or(page.getByText('Nenhuma tarefa ainda')).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: desfeita })).toHaveCount(0);
  });
  const buscaId = randomUUID();
  const comAcento = `Ação ${buscaId}`;
  const semAcento = `Acao ${buscaId} extra`;
  const diaDistante = '2031-06-15';
  const busca = page.getByLabel('Buscar tarefas');
  const resultadosBusca = page.getByRole('list', { name: 'Resultados da busca' });

  await test.step('cria duas tarefas pela API numa data distante, uma com acento e alta, outra baixa', async () => {
    expect((await page.request.post('/api/todos', { data: { title: comAcento, plannedDate: diaDistante, priority: 'alta' } })).ok()).toBeTruthy();
    expect((await page.request.post('/api/todos', { data: { title: semAcento, plannedDate: diaDistante, priority: 'baixa' } })).ok()).toBeTruthy();
    await page.reload();
    await expect(busca).toBeVisible();
  });

  await test.step(`digita "acao ${buscaId}" e vê o resultado com a data e "2 resultados"`, async () => {
    await busca.pressSequentially(`acao ${buscaId}`, { delay: 60 });
    await expect(resultadosBusca).toBeVisible();
    await expect(resultadosBusca.getByRole('listitem').filter({ hasText: comAcento })).toContainText('15/06/2031');
    await expect(page.getByText('2 resultados')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toHaveCount(0);
  });

  await test.step('filtra por importância Alta e vê só uma, "1 resultado"', async () => {
    await abrirMenu(page, 'Filtros');
    await page.getByLabel('Filtrar importância').selectOption('alta');
    await expect(page.getByText('1 resultado', { exact: true })).toBeVisible();
    await expect(resultadosBusca.getByRole('listitem')).toHaveCount(1);
    await expect(resultadosBusca).toContainText(comAcento);
  });

  await test.step('busca um texto inexistente e vê "Nenhuma tarefa encontrada"', async () => {
    await busca.fill(`inexistente ${buscaId}`);
    await expect(page.getByText(`Nenhuma tarefa encontrada para «inexistente ${buscaId}»`)).toBeVisible();
    await expect(page.getByText('Há filtros ativos: experimente outra opção em Filtros.')).toBeVisible();
    await busca.fill(`acao ${buscaId}`);
    await expect(resultadosBusca.getByRole('listitem')).toHaveCount(1);
  });

  await test.step('clica no resultado: a visão Dia abre na data com a tarefa e o campo fica vazio', async () => {
    await resultadosBusca.getByRole('button', { name: new RegExp(`^${comAcento}`) }).click();
    await expect(nav.locator('time')).toHaveAttribute('datetime', diaDistante);
    await expect(page.getByRole('checkbox', { name: comAcento })).toBeFocused();
    await expect(busca).toHaveValue('');
  });

  await test.step('digita de novo, aperta Esc e a agenda volta', async () => {
    await busca.pressSequentially(`acao ${buscaId}`, { delay: 60 });
    await expect(resultadosBusca).toBeVisible();
    await busca.press('Escape');
    await expect(resultadosBusca).toHaveCount(0);
    await expect(busca).toHaveValue('');
    await expect(busca).toBeFocused();
    await expect(page.getByRole('checkbox', { name: comAcento })).toBeVisible();
  });

  // Limpa o filtro de importância antes de testar o remanejamento por arrasto.
  await abrirMenu(page, 'Filtros');
  await page.getByLabel('Filtrar importância').selectOption('Todas');
  await page.keyboard.press('Escape');

  const arrastadaDia = `Arrastar Dia ${randomUUID()}`;
  const arrastadaSemana = `Arrastar Semana ${randomUUID()}`;
  let diaOrigem = '';
  let dataDestinoIso = '';

  await test.step('no Dia, arrasta uma tarefa até outro dia da faixa: ela sai da lista atual sem copiar e persiste no destino', async () => {
    await nav.getByRole('button', { name: 'Hoje' }).click();
    // Usa a próxima semana para que todos os 7 dias estejam no futuro em qualquer dia da semana (sem projeção de atraso).
    await nav.getByRole('button', { name: 'Próxima semana' }).click();
    diaOrigem = (await nav.locator('time').getAttribute('datetime'))!;
    await campo.fill(arrastadaDia);
    await campo.press('Enter');
    await expect(page.getByRole('checkbox', { name: arrastadaDia })).toBeVisible();

    const faixa = page.getByRole('group', { name: 'Faixa de dias' });
    const destino = faixa.getByRole('button').and(page.locator('[aria-pressed="false"]')).last();
    const rotuloDestino = (await destino.getAttribute('aria-label'))!;
    const [, dd, mm, yyyy] = rotuloDestino.match(/(\d{2})\/(\d{2})\/(\d{4})/)!;
    dataDestinoIso = `${yyyy}-${mm}-${dd}`;
    const itemArrastado = page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: arrastadaDia }) });

    // Inicia o arrasto com o mouse, confere a ficha compacta (~240 px) com destino ao vivo e solta no dia escolhido.
    const [caixaOrigem, caixaDestino] = await Promise.all([itemArrastado.boundingBox(), destino.boundingBox()]);
    await page.mouse.move(caixaOrigem!.x + 60, caixaOrigem!.y + caixaOrigem!.height / 2);
    await page.mouse.down();
    await page.mouse.move(caixaDestino!.x + caixaDestino!.width / 2, caixaDestino!.y + caixaDestino!.height / 2, { steps: 8 });
    const ficha = page.locator('.todo-drag-chip');
    await expect(ficha).toBeVisible();
    await expect(ficha).toContainText(arrastadaDia);
    await expect(ficha).toContainText(`→ `);
    await expect(ficha).toContainText(`${dd}/${mm}`);
    const caixaFicha = await ficha.locator('.todo-drag-chip-body').boundingBox();
    expect(caixaFicha!.width).toBeLessThan(280);
    await page.mouse.up();

    await expect(page.getByRole('checkbox', { name: arrastadaDia })).toHaveCount(0);
    await expect(nav.locator('time')).toHaveAttribute('datetime', diaOrigem);

    await faixa.getByRole('button', { name: new RegExp(`${dd}/${mm}/${yyyy}`) }).click();
    await expect(page.getByRole('checkbox', { name: arrastadaDia })).toBeVisible();

    await page.reload();
    await page.getByLabel('Data planejada').fill(diaOrigem);
    await expect(page.getByRole('checkbox', { name: arrastadaDia })).toHaveCount(0);
    await page.getByLabel('Data planejada').fill(dataDestinoIso);
    await expect(page.getByRole('checkbox', { name: arrastadaDia })).toBeVisible();
  });

  await test.step('na Semana, arrasta uma tarefa de uma coluna para outra e persiste ao recarregar', async () => {
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    await expect(page.locator('.week-day')).toHaveCount(7);

    await campo.fill(arrastadaSemana);
    await campo.press('Enter');
    const origem = page.locator('.week-day').filter({ has: page.locator(`time[datetime="${dataDestinoIso}"]`) });
    const destino = page.locator('.week-day').filter({ has: page.locator(`time[datetime="${diaOrigem}"]`) });
    const itemSemana = origem.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: arrastadaSemana }) });
    await expect(itemSemana).toBeVisible();

    await itemSemana.dragTo(destino);
    await expect(origem.getByRole('checkbox', { name: arrastadaSemana })).toHaveCount(0);
    await expect(destino.getByRole('checkbox', { name: arrastadaSemana })).toBeVisible();

    await page.reload();
    await page.getByLabel('Data planejada').fill(diaOrigem);
    await page.getByRole('button', { name: 'Semana', exact: true }).click();
    const origemApos = page.locator('.week-day').filter({ has: page.locator(`time[datetime="${dataDestinoIso}"]`) });
    const destinoApos = page.locator('.week-day').filter({ has: page.locator(`time[datetime="${diaOrigem}"]`) });
    await expect(origemApos.getByRole('checkbox', { name: arrastadaSemana })).toHaveCount(0);
    await expect(destinoApos.getByRole('checkbox', { name: arrastadaSemana })).toBeVisible();
  });
});
