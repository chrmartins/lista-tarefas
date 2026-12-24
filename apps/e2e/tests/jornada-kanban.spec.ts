import { abrirKanban, fecharMenu } from './kanban-menu.js';
import { escolherNaLista } from './select.js';
import { expect, type Locator } from '@playwright/test';
import { test } from './conta.js';
import { criarCartao, criarProjeto, quadroDe } from './projetos.js';

test.describe('Jornada: kanban', () => {
  test('CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar', async ({ page, request }) => {
    const menu = page.getByRole('navigation', { name: 'Principal' });
    const tarefas = menu.getByRole('link', { name: 'Tarefas' });
    const kanban = menu.getByRole('button', { name: 'Kanban', exact: true });
    // Os projetos existem antes de abrir a página: a lista da barra lateral é lida uma vez, sem sondar o servidor.
    const projeto = await criarProjeto(request, 'Reforma');
    const outro = await criarProjeto(request, 'Viagem');
    const cartaoDoOutro = `Passagem ${Date.now()}`;
    await criarCartao(request, outro.id, 'A fazer', cartaoDoOutro);

    await test.step('abre a raiz e cai em /tarefas', async () => {
      await page.goto('/');
      await expect(page).toHaveURL(/\/tarefas$/);
      await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: 'Fluxo' })).toBeVisible();
      await expect(page.getByRole('main').getByText('API: ok')).toBeAttached();
      await expect(tarefas).toHaveAttribute('aria-current', 'page');
    });

    const link = (nome: string) => page.getByRole('menuitem', { name: nome });

    await test.step('vai a /kanban pelo menu lateral e a /tarefas de volta', async () => {
      await page.evaluate(() => { (window as unknown as { marcador: string }).marcador = 'vivo'; });
      await abrirKanban(page);
      await link(projeto.name).click();
      await expect(page).toHaveURL(/\/kanban\/\d+$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Fluxo' })).toBeVisible();
      await expect(menu).toBeVisible();
      await expect(kanban).toHaveAttribute('aria-current', 'page');
      await expect(tarefas).not.toHaveAttribute('aria-current');
      // Navegação do lado do cliente: o marcador em `window` sobrevive.
      expect(await page.evaluate(() => (window as unknown as { marcador?: string }).marcador)).toBe('vivo');

      await tarefas.click();
      await expect(page).toHaveURL(/\/tarefas$/);
      await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toBeVisible();
      await expect(tarefas).toHaveAttribute('aria-current', 'page');
      await expect(kanban).not.toHaveAttribute('aria-current');
    });

    await test.step('abre o projeto pela barra lateral: o nome vira o título, "Kanban" fica embaixo e recarregar volta ao mesmo projeto', async () => {
      await page.goto('/tarefas');
      await abrirKanban(page);
      await link(projeto.name).click();
      await expect(page).toHaveURL(new RegExp(`/kanban/${projeto.id}$`));
      await expect(page.getByRole('heading', { level: 2, name: projeto.name })).toBeVisible();
      await expect(page.getByRole('main').getByText('Kanban', { exact: true })).toBeVisible();
      await expect(kanban).toHaveAttribute('aria-current', 'page');
      await abrirKanban(page);
      await expect(link(projeto.name)).toHaveAttribute('aria-current', 'page');
      await expect(link(outro.name)).not.toHaveAttribute('aria-current');
      await fecharMenu(page);
      await page.reload();
      await expect(page).toHaveURL(new RegExp(`/kanban/${projeto.id}$`));
      await expect(page.getByRole('heading', { level: 2, name: projeto.name })).toBeVisible();
      await expect(kanban).toHaveAttribute('aria-current', 'page');
    });

    await test.step('vê as três raias do quadro padrão lado a lado, na ordem', async () => {
      const raias = page.getByRole('region');
      await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
      const nomes = await raias.evaluateAll((els) => els.map((el) => el.querySelector('h3')?.textContent));
      expect(nomes.slice(0, 3)).toEqual(['A fazer', 'Fazendo', 'Feito']);
      const caixas = await Promise.all(['A fazer', 'Fazendo', 'Feito'].map((nome) => page.getByRole('region', { name: nome }).boundingBox()));
      expect(caixas[0]!.x).toBeLessThan(caixas[1]!.x);
      expect(caixas[1]!.x).toBeLessThan(caixas[2]!.x);
      expect(Math.abs(caixas[0]!.y - caixas[1]!.y)).toBeLessThanOrEqual(1);
    });

    await test.step('troca de projeto pela barra lateral: cada quadro mostra os próprios cartões, o número na lista confere e recarregar fica no mesmo projeto', async () => {
      await abrirKanban(page);
      await expect(link(outro.name)).toHaveText(/1$/);
      await link(outro.name).click();
      await expect(page).toHaveURL(new RegExp(`/kanban/${outro.id}$`));
      await expect(page.getByRole('heading', { level: 2, name: outro.name })).toBeVisible();
      await expect(page.getByRole('button', { name: cartaoDoOutro })).toBeVisible();
      await page.reload();
      await expect(page).toHaveURL(new RegExp(`/kanban/${outro.id}$`));
      await expect(page.getByRole('button', { name: cartaoDoOutro })).toBeVisible();
      await abrirKanban(page);
      await link(projeto.name).click();
      await expect(page.getByRole('heading', { level: 2, name: projeto.name })).toBeVisible();
      await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
      await expect(page.getByRole('button', { name: cartaoDoOutro })).toHaveCount(0);
    });

    const titulo = `Cartão ${Date.now()}`;
    const aFazer = page.getByRole('region', { name: 'A fazer' });
    const cartao = (nome: string) => aFazer.getByRole('button', { name: nome });
    const novo = page.getByRole('button', { name: 'Novo cartão' });
    const dialogo = page.getByRole('dialog');
    const campoTitulo = dialogo.getByRole('textbox', { name: 'Título' });

    await test.step('cria um cartão em A fazer: o diálogo abre em branco, Salvar fecha e o cartão fica no fim', async () => {
      await novo.click();
      await expect(dialogo).toBeVisible();
      await expect(campoTitulo).toBeFocused();
      await campoTitulo.pressSequentially(titulo, { delay: 60 });
      await dialogo.getByRole('textbox', { name: 'Descrição' }).pressSequentially('detalhes do cartão', { delay: 30 });
      await dialogo.getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(cartao(titulo)).toBeVisible();
      await expect(aFazer.getByRole('listitem').last()).toContainText(titulo);
      await expect(novo).toBeFocused();
    });

    await test.step('recarrega e o cartão continua', async () => {
      await page.reload();
      await expect(cartao(titulo)).toBeVisible();
    });

    const editado = `${titulo} editado`;
    await test.step('abre o cartão, edita e salva: o cartão muda e continua assim depois de recarregar', async () => {
      await cartao(titulo).click();
      await expect(dialogo).toBeVisible();
      await expect(campoTitulo).toHaveValue(titulo);
      await expect(dialogo.getByRole('textbox', { name: 'Descrição' })).toBeFocused();
      await expect(dialogo.getByRole('textbox', { name: 'Descrição' })).toHaveValue('detalhes do cartão');
      await campoTitulo.click();
      await campoTitulo.press('End');
      await campoTitulo.pressSequentially(' editado', { delay: 60 });
      await dialogo.getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(cartao(editado)).toBeFocused();
      await page.reload();
      await expect(cartao(editado)).toBeVisible();
    });

    await test.step('tenta fechar com texto digitado, continua editando e depois descarta', async () => {
      await novo.click();
      await campoTitulo.pressSequentially('Não vai salvar', { delay: 60 });
      await page.keyboard.press('Escape');
      const aviso = page.getByRole('alertdialog', { name: 'Descartar alterações?' });
      await expect(aviso).toBeVisible();
      await aviso.getByRole('button', { name: 'Continuar editando' }).click();
      await expect(campoTitulo).toHaveValue('Não vai salvar');
      await expect(campoTitulo).toBeFocused();
      await dialogo.getByRole('button', { name: 'Cancelar' }).click();
      await aviso.getByRole('button', { name: 'Descartar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(aFazer.getByRole('button', { name: 'Não vai salvar' })).toHaveCount(0);
      await expect(novo).toBeFocused();
    });

    await test.step('exclui o cartão com confirmação: Esc só cancela a confirmação e Excluir apaga', async () => {
      await cartao(editado).click();
      await dialogo.getByRole('button', { name: 'Excluir cartão' }).click();
      const confirmacao = page.getByRole('alertdialog', { name: 'Excluir este cartão?' });
      await expect(confirmacao.getByRole('button', { name: 'Cancelar' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(confirmacao).toBeHidden();
      await expect(dialogo).toBeVisible();
      await dialogo.getByRole('button', { name: 'Excluir cartão' }).click();
      await confirmacao.getByRole('button', { name: 'Excluir' }).click();
      await expect(dialogo).toBeHidden();
      await expect(cartao(editado)).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
      await expect(cartao(editado)).toHaveCount(0);
    });

    await test.step('move cartões só pelo teclado: para Fazendo, Subir e Descer, com recarga conferindo a ordem; Esc fecha o menu e o foco volta ao ⋯', async () => {
      const a = `Mover A ${Date.now()}`;
      const b = `Mover B ${Date.now()}`;
      const fazendo = page.getByRole('region', { name: 'Fazendo' });
      const titulos = (regiao: typeof aFazer) => regiao.getByRole('listitem').locator('.kanban-card-title').allTextContents();
      const c = `Mover C ${Date.now()}`;
      for (const nome of [a, b, c]) {
        await novo.click();
        await campoTitulo.pressSequentially(nome, { delay: 30 });
        await dialogo.getByRole('button', { name: 'Salvar' }).click();
        await expect(dialogo).toBeHidden();
        await expect(cartao(nome)).toBeVisible();
      }
      const menuDe = (regiao: typeof aFazer, nome: string) => regiao.getByRole('listitem').filter({ hasText: nome }).getByRole('button', { name: 'Ações do cartão' });

      // Tab até o ⋯ do cartão A (logo depois do botão que o abre), Enter abre, Esc fecha e devolve o foco.
      await cartao(a).focus();
      await page.keyboard.press('Tab');
      await expect(menuDe(aFazer, a)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Mover para Fazendo' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menuitem', { name: 'Mover para Fazendo' })).toBeHidden();
      await expect(menuDe(aFazer, a)).toBeFocused();

      // Mover para Fazendo: Enter abre, Tab até o item, Enter escolhe.
      await page.keyboard.press('Enter');
      await page.getByRole('menuitem', { name: 'Mover para Fazendo' }).focus();
      await page.keyboard.press('Enter');
      await expect(fazendo.getByRole('listitem').filter({ hasText: a })).toBeVisible();
      await expect(aFazer.getByRole('listitem').filter({ hasText: a })).toHaveCount(0);
      await expect(menuDe(fazendo, a)).toBeFocused();
      await expect(page.getByRole('status').filter({ hasText: 'Cartão movido para Fazendo' })).toHaveCount(1);
      await page.reload();
      await expect(cartao(b)).toBeVisible();
      expect((await titulos(fazendo)).at(-1)).toBe(a);

      // Subir e Descer o cartão C (o último de A fazer): sobe um lugar, desce de volta, a ordem sobrevive à recarga.
      const antes = await titulos(aFazer);
      await menuDe(aFazer, c).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Descer' })).toBeDisabled();
      await page.getByRole('menuitem', { name: 'Subir' }).focus();
      await page.keyboard.press('Enter');
      await expect(menuDe(aFazer, c)).toBeFocused();
      await expect.poll(async () => (await titulos(aFazer)).indexOf(c)).toBe(antes.indexOf(c) - 1);
      const subiu = await titulos(aFazer);
      await page.reload();
      await expect(cartao(c)).toBeVisible();
      expect(await titulos(aFazer)).toEqual(subiu);
      await menuDe(aFazer, c).focus();
      await page.keyboard.press('Enter');
      await page.getByRole('menuitem', { name: 'Descer' }).focus();
      await page.keyboard.press('Enter');
      await expect(menuDe(aFazer, c)).toBeFocused();
      await expect.poll(() => titulos(aFazer)).toEqual(antes);
      await page.reload();
      await expect(cartao(c)).toBeVisible();
      expect(await titulos(aFazer)).toEqual(antes);
    });

    await test.step('arrasta cartões com o mouse: entre dois cartões de Fazendo, reordena, mostra o espaço de queda e devolve ao soltar fora', async () => {
      const quadro = await quadroDe(request, projeto.id);
      const raiaId = (nomeDaRaia: string) => quadro.lanes.find((raia) => raia.name === nomeDaRaia)!.id;
      const criar = async (nomeDaRaia: string, titulo: string) => {
        const resposta = await request.post(`/api/kanban/lanes/${raiaId(nomeDaRaia)}/cards`, { data: { title: titulo } });
        return ((await resposta.json()) as { id: number }).id;
      };
      const marca = Date.now();
      const x1 = `Arrasta X1 ${marca}`;
      const x2 = `Arrasta X2 ${marca}`;
      const y = `Arrasta Y ${marca}`;
      const ids = [await criar('Fazendo', x1), await criar('Fazendo', x2), await criar('A fazer', y)];
      const fazendo = page.getByRole('region', { name: 'Fazendo' });
      const titulos = () => fazendo.getByRole('listitem').locator('.kanban-card-title').allTextContents();
      const ordemDosTres = async () => (await titulos()).filter((t) => [x1, x2, y].includes(t));
      const moves: string[] = [];
      page.on('request', (pedido) => { if (pedido.method() === 'POST' && pedido.url().endsWith('/move')) moves.push(pedido.url()); });
      try {
        await page.reload();
        const caixa = async (nomeDoCartao: string) => {
          const botao = page.getByRole('button', { name: nomeDoCartao });
          await botao.scrollIntoViewIfNeeded();
          return (await botao.boundingBox())!;
        };
        /** Segura o cartão com o mouse e o leva até o ponto, passando do limiar; devolve o que fazer ao chegar. */
        const arrastar = async (nomeDoCartao: string, alvoX: number, alvoY: number) => {
          const origem = await caixa(nomeDoCartao);
          await page.mouse.move(origem.x + origem.width / 2, origem.y + origem.height / 2);
          await page.mouse.down();
          await page.mouse.move(origem.x + origem.width / 2 + 12, origem.y + origem.height / 2 + 12, { steps: 3 });
          await page.mouse.move(alvoX, alvoY, { steps: 10 });
        };

        // Y de A fazer para entre X1 e X2 de Fazendo.
        const primeiro = await caixa(x1);
        await arrastar(y, primeiro.x + primeiro.width / 2, primeiro.y + primeiro.height + 3);
        await expect(page.locator('.kanban-drag-chip')).toContainText(y);
        await expect(fazendo).toHaveAttribute('data-drop-over', 'true');
        const espaco = page.locator('.kanban-drop-slot');
        await expect(espaco).toBeVisible();
        const [e, a, b] = [(await espaco.boundingBox())!, await caixa(x1), await caixa(x2)];
        expect(e.y, 'o espaço fica depois de X1').toBeGreaterThanOrEqual(a.y + a.height - 1);
        expect(e.y + e.height, 'e antes de X2').toBeLessThanOrEqual(b.y + 1);
        await page.mouse.up();
        await expect(page.locator('.kanban-drop-slot')).toHaveCount(0);
        await expect.poll(ordemDosTres).toEqual([x1, y, x2]);
        await expect.poll(() => moves.length).toBe(1);
        await page.reload();
        await expect(page.getByRole('button', { name: x1 })).toBeVisible();
        expect(await ordemDosTres()).toEqual([x1, y, x2]);

        // X2 sobe para antes de X1, na mesma raia.
        const topo = await caixa(x1);
        await arrastar(x2, topo.x + topo.width / 2, topo.y + 4);
        await page.mouse.up();
        await expect.poll(ordemDosTres).toEqual([x2, x1, y]);
        await page.reload();
        await expect(page.getByRole('button', { name: x1 })).toBeVisible();
        expect(await ordemDosTres()).toEqual([x2, x1, y]);

        // Soltar fora de qualquer raia (no cabeçalho do app): o cartão volta e nada é enviado.
        const antes = moves.length;
        await arrastar(y, 600, 20);
        await expect(page.locator('.kanban-drag-chip')).toBeVisible();
        await page.mouse.up();
        await expect(page.locator('.kanban-drag-chip')).toHaveCount(0);
        expect(await ordemDosTres()).toEqual([x2, x1, y]);
        expect(moves.length).toBe(antes);
        await expect(page.getByRole('alert').filter({ hasText: /mover/i })).toHaveCount(0);
      } finally {
        for (const id of ids) await request.delete(`/api/kanban/cards/${id}`);
        page.removeAllListeners('request');
      }
    });

    const nome = `Raia ${Date.now()}`;
    const menuDaRaia = (raia: string) => page.getByRole('region', { name: raia }).getByRole('button', { name: 'Ações da raia' });
    const nomesDasRaias = () => page.getByRole('region').evaluateAll((els) => els.map((el) => el.querySelector('h3')?.textContent));

    await test.step('cria uma raia com nome único, recarrega e ela continua no fim', async () => {
      const raias = page.getByRole('region');
      test.skip(await raias.count() >= 10, 'o quadro já tem 10 raias (sobras de execuções antigas)');
      await page.getByRole('button', { name: /Nova raia/ }).click();
      const campo = page.getByRole('textbox', { name: 'Nome da nova raia' });
      await expect(campo).toBeFocused();
      await campo.pressSequentially(nome, { delay: 60 });
      await campo.press('Enter');
      const nova = page.getByRole('region', { name: nome });
      await expect(nova).toBeVisible();
      await expect(campo).toBeHidden();
      await page.reload();
      await expect(page.getByRole('region', { name: nome })).toBeVisible();
      const ultima = await page.getByRole('region').last().evaluate((el) => el.querySelector('h3')?.textContent);
      expect(ultima).toBe(nome);
    });

    const renomeada = `${nome} nova`;
    await test.step('renomeia a raia que criou: Enter salva, o nome muda e continua depois de recarregar', async () => {
      await menuDaRaia(nome).click();
      await page.getByRole('menuitem', { name: 'Renomear' }).click();
      const campo = page.getByRole('textbox', { name: 'Nome da raia' });
      await expect(campo).toBeFocused();
      await campo.press('End');
      await campo.pressSequentially(' nova', { delay: 60 });
      await campo.press('Enter');
      await expect(campo).toBeHidden();
      await expect(page.getByRole('region', { name: renomeada })).toBeVisible();
      await expect(menuDaRaia(renomeada)).toBeFocused();
      await page.reload();
      await expect(page.getByRole('region', { name: renomeada })).toBeVisible();
      await expect(page.getByRole('region', { name: nome, exact: true })).toHaveCount(0);
    });

    await test.step('move a raia para a esquerda: ela passa à frente de Feito, o foco fica no ⋯ dela e a ordem sobrevive à recarga', async () => {
      await menuDaRaia(renomeada).click();
      await page.getByRole('menuitem', { name: 'Mover para a esquerda' }).click();
      await expect.poll(async () => (await nomesDasRaias()).slice(-2)).toEqual([renomeada, 'Feito']);
      await expect(menuDaRaia(renomeada)).toBeFocused();
      await page.reload();
      await expect(page.getByRole('region', { name: renomeada })).toBeVisible();
      expect((await nomesDasRaias()).slice(-2)).toEqual([renomeada, 'Feito']);
    });

    const cartaoDaRaia = `Cartão da raia ${Date.now()}`;
    await test.step('cria um cartão escolhendo a raia nova (não a primeira) e tenta apagar a raia com um cartão: a confirmação diz quantos, Esc cancela e "Mover e apagar" leva o cartão para Feito', async () => {
      const raia = page.getByRole('region', { name: renomeada });
      // O campo "Raia" começa na primeira; escolher outra (que não é a primeira) cria o cartão no fim dela.
      await novo.click();
      await expect(dialogo.getByRole('combobox', { name: 'Raia' })).toContainText(await page.locator('.kanban-board section h3').first().textContent() ?? '');
      await escolherNaLista(page, dialogo.getByRole('combobox', { name: 'Raia' }), renomeada);
      await dialogo.getByRole('textbox', { name: 'Título' }).pressSequentially(cartaoDaRaia, { delay: 30 });
      await dialogo.getByRole('button', { name: 'Salvar' }).click();
      await expect(raia.getByRole('button', { name: cartaoDaRaia })).toBeVisible();

      await menuDaRaia(renomeada).click();
      await page.getByRole('menuitem', { name: 'Apagar raia' }).click();
      const confirmacao = page.getByRole('alertdialog');
      await expect(confirmacao).toContainText('tem 1 cartão');
      await expect(confirmacao.getByRole('button', { name: 'Cancelar' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(confirmacao).toBeHidden();
      await expect(menuDaRaia(renomeada)).toBeFocused();
      await expect(raia.getByRole('button', { name: cartaoDaRaia })).toBeVisible();

      await menuDaRaia(renomeada).click();
      await page.getByRole('menuitem', { name: 'Apagar raia' }).click();
      await escolherNaLista(page, confirmacao.getByRole('combobox', { name: 'Mover todos para' }), 'Feito');
      await confirmacao.getByRole('button', { name: 'Mover e apagar' }).click();
      await expect(page.getByRole('region', { name: renomeada })).toHaveCount(0);
      const feito = page.getByRole('region', { name: 'Feito' });
      await expect(feito.getByRole('listitem').last()).toContainText(cartaoDaRaia);
      await expect(page.getByRole('heading', { level: 2, name: projeto.name })).toBeFocused();
      await page.reload();
      await expect(page.getByRole('region', { name: 'Feito' }).getByRole('button', { name: cartaoDaRaia })).toBeVisible();
      await expect(page.getByRole('region', { name: renomeada })).toHaveCount(0);
    });

    await test.step('apaga a raia vazia (e o cartão que sobrou em Feito): o quadro volta às raias do início', async () => {
      const vazia = `Vazia ${Date.now()}`;
      await page.getByRole('button', { name: /Nova raia/ }).click();
      await page.getByRole('textbox', { name: 'Nome da nova raia' }).fill(vazia);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('region', { name: vazia })).toBeVisible();
      await menuDaRaia(vazia).click();
      await page.getByRole('menuitem', { name: 'Apagar raia' }).click();
      const confirmacao = page.getByRole('alertdialog', { name: `Apagar a raia “${vazia}”?` });
      await expect(confirmacao.getByRole('combobox')).toHaveCount(0);
      await confirmacao.getByRole('button', { name: 'Apagar' }).click();
      await expect(page.getByRole('region', { name: vazia })).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('region', { name: 'Feito' })).toBeVisible();
      await expect(page.getByRole('region', { name: vazia })).toHaveCount(0);

      // Limpeza: o cartão que veio da raia apagada.
      await page.getByRole('region', { name: 'Feito' }).getByRole('button', { name: cartaoDaRaia }).click();
      await dialogo.getByRole('button', { name: 'Excluir cartão' }).click();
      await page.getByRole('alertdialog', { name: 'Excluir este cartão?' }).getByRole('button', { name: 'Excluir' }).click();
      await expect(page.getByRole('button', { name: cartaoDaRaia })).toHaveCount(0);
      expect((await nomesDasRaias()).slice(0, 3)).toEqual(['A fazer', 'Fazendo', 'Feito']);
    });

    // Tela quase cheia do cartão, com a descrição no limite de 50.000 caracteres.
    const longo = `Longo ${Date.now()}`;
    const descricaoLonga = 'linha de texto da especificação do cartão\n'.repeat(1200).slice(0, 50000);
    const campoDescricao = dialogo.getByRole('textbox', { name: 'Descrição' });
    const caixa = async (alvo: Locator) => (await alvo.boundingBox())!;

    await test.step('cria um cartão com a descrição de 50.000 caracteres', async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await novo.click();
      await campoTitulo.fill(longo);
      await campoDescricao.fill(descricaoLonga);
      await dialogo.getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(cartao(longo)).toBeVisible();
    });

    await test.step('a 1280 px o diálogo ocupa a janela menos 24 px, e topo e rodapé seguem à vista depois de rolar a descrição', async () => {
      await cartao(longo).click();
      await expect(campoDescricao).toBeFocused();
      const painel = await caixa(dialogo);
      expect(painel).toMatchObject({ x: 24, y: 24, width: 1280 - 48, height: 800 - 48 });
      await campoDescricao.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      const topo = await caixa(campoTitulo);
      const fechar = await caixa(dialogo.getByRole('button', { name: 'Fechar' }));
      const salvar = await caixa(dialogo.getByRole('button', { name: 'Salvar' }));
      const texto = await caixa(campoDescricao);
      expect(topo.y).toBeGreaterThanOrEqual(painel.y);
      expect(fechar.y + fechar.height).toBeLessThanOrEqual(texto.y + 1);
      expect(salvar.y + salvar.height).toBeLessThanOrEqual(painel.y + painel.height);
      // A descrição ocupa a altura entre o topo e o rodapé (sobra só o respiro).
      expect(salvar.y - (texto.y + texto.height)).toBeLessThan(40);
      expect(await campoDescricao.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    });

    await test.step('a página atrás não rola com a roda e a rolagem volta ao fechar, na mesma posição', async () => {
      await dialogo.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialogo).toBeHidden();
      await page.evaluate(() => {
        const espaco = document.createElement('div');
        espaco.id = 'espaco-teste';
        espaco.style.height = '3000px';
        document.body.append(espaco);
        window.scrollTo(0, 120);
      });
      expect(await page.evaluate(() => window.scrollY)).toBe(120);
      await cartao(longo).evaluate((el) => (el as HTMLElement).click());
      await expect(dialogo).toBeVisible();
      await page.mouse.move(10, 400);
      await page.mouse.wheel(0, 600);
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
      expect(await page.evaluate(() => window.scrollY)).toBe(120);
      await dialogo.getByRole('button', { name: 'Fechar' }).click();
      await expect(dialogo).toBeHidden();
      expect(await page.evaluate(() => window.scrollY)).toBe(120);
      // A trava de rolagem do `Dialog` sai no quadro seguinte ao fechamento: a roda é repetida até valer.
      await expect.poll(async () => { await page.mouse.wheel(0, 200); return page.evaluate(() => window.scrollY); }).toBeGreaterThan(120);
      await page.evaluate(() => { document.getElementById('espaco-teste')?.remove(); window.scrollTo(0, 0); });
    });

    await test.step('a 375 px o diálogo ocupa a janela inteira, com topo e rodapé à vista', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await cartao(longo).click();
      expect(await caixa(dialogo)).toMatchObject({ x: 0, y: 0, width: 375, height: 812 });
      const salvar = await caixa(dialogo.getByRole('button', { name: 'Salvar' }));
      const fechar = await caixa(dialogo.getByRole('button', { name: 'Fechar' }));
      expect(fechar.y).toBeGreaterThanOrEqual(0);
      expect(fechar.x + fechar.width).toBeLessThanOrEqual(375);
      expect(salvar.y + salvar.height).toBeLessThanOrEqual(812);
      await dialogo.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialogo).toBeHidden();
    });

    await test.step('CA-6: a 1920 px a descrição usa a largura toda do diálogo para a escrita', async () => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await cartao(longo).click();
      const painel = await caixa(dialogo);
      const texto = await caixa(campoDescricao);
      // Só os recuos laterais do miolo ficam de fora (cerca de 2 x 1,5rem).
      expect(texto.width).toBeGreaterThan(painel.width - 80);
      expect(Math.abs(texto.x + texto.width / 2 - (painel.x + painel.width / 2))).toBeLessThanOrEqual(2);
    });

    await test.step('exclui o cartão longo', async () => {
      await dialogo.getByRole('button', { name: 'Excluir cartão' }).click();
      await page.getByRole('alertdialog', { name: 'Excluir este cartão?' }).getByRole('button', { name: 'Excluir' }).click();
      await expect(dialogo).toBeHidden();
      await expect(cartao(longo)).toHaveCount(0);
      await page.setViewportSize({ width: 1280, height: 720 });
    });
  });

  test('CA-13: o erro do Kanban, aberto direto, tem a mesma cor, borda e fundo do erro da agenda', async ({ page, request }) => {
    const projeto = await criarProjeto(request);
    const estilo = (el: Element) => {
      const c = getComputedStyle(el);
      return { color: c.color, borderTopColor: c.borderTopColor, borderTopWidth: c.borderTopWidth, backgroundColor: c.backgroundColor };
    };

    // O erro da agenda é a medida: uma sonda com `.todo-error` em /tarefas.
    await page.goto('/tarefas');
    await expect(page.getByRole('textbox', { name: 'Nova tarefa' })).toBeVisible();
    await page.evaluate(() => {
      const sonda = document.createElement('p');
      sonda.className = 'todo-error';
      sonda.textContent = 'sonda';
      document.body.append(sonda);
    });
    const esperado = await page.locator('p.todo-error', { hasText: 'sonda' }).evaluate(estilo);

    await page.goto(`/kanban/${projeto.id}`);
    await page.getByRole('button', { name: /Nova raia/ }).click();
    await page.getByRole('textbox', { name: 'Nome da nova raia' }).press('Enter');
    const erro = page.getByRole('alert').filter({ hasText: /nome/i });
    await expect(erro).toBeVisible();
    expect(await erro.evaluate(estilo)).toEqual(esperado);
  });

  test('CA-1, CA-2, CA-3, CA-5, CA-6, CA-8, CA-9: cria, renomeia e exclui projetos pela barra lateral', async ({ page, request }) => {
    const sufixo = Date.now();
    const nomeA = `Obra ${sufixo}`;
    const nomeB = `Mudança ${sufixo}`;
    const renomeado = `Casa ${sufixo}`;
    const menu = page.getByRole('navigation', { name: 'Principal' });
    const kanban = menu.getByRole('button', { name: 'Kanban', exact: true });
    const novoProjeto = page.getByRole('menuitem', { name: '+ Novo projeto' });
    const campo = page.getByRole('dialog').getByRole('textbox', { name: 'Nome do projeto' });
    const link = (nome: string) => page.locator('a.project-link', { hasText: nome });
    /** Confere itens do menu "Kanban" e o fecha em seguida. */
    async function noMenu(conferir: () => Promise<void>) {
      await abrirKanban(page);
      await conferir();
      await fecharMenu(page);
    }
    async function irPara(nome: string) {
      await abrirKanban(page);
      await link(nome).click();
    }
    async function abrirNovoProjeto() {
      await abrirKanban(page);
      await novoProjeto.click();
    }
    const titulo = (nome: string) => page.getByRole('heading', { level: 2, name: nome });
    const menuDoProjeto = page.getByRole('button', { name: 'Renomear projeto' });
    const idAberto = () => Number(new URL(page.url()).pathname.split('/').pop());
    const ids: number[] = [];

    async function criar(nome: string) {
      await abrirNovoProjeto();
      await expect(campo).toBeFocused();
      await campo.pressSequentially(nome, { delay: 60 });
      await campo.press('Enter');
      await expect(titulo(nome)).toBeFocused();
      await expect(campo).toBeHidden();
      await noMenu(() => expect(link(nome)).toHaveAttribute('aria-current', 'page'));
      ids.push(idAberto());
    }

    async function criarCartao(nome: string) {
      await page.getByRole('button', { name: 'Novo cartão' }).click();
      const dialogo = page.getByRole('dialog');
      await dialogo.getByRole('textbox', { name: 'Título' }).pressSequentially(nome, { delay: 30 });
      await dialogo.getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(page.getByRole('button', { name: nome })).toBeVisible();
    }

    try {
      await test.step('"+ Novo projeto" vira o campo com foco; Esc fecha e o foco volta ao botão; vazio mostra o erro', async () => {
        await page.goto('/tarefas');
        await abrirNovoProjeto();
        await expect(campo).toBeFocused();
        await campo.pressSequentially('rascunho', { delay: 30 });
        await campo.press('Escape');
        await expect(campo).toBeHidden();
        await expect(kanban).toBeFocused();
        await abrirNovoProjeto();
        await campo.press('Enter');
        await expect(page.getByRole('alert').filter({ hasText: 'Dê um nome ao projeto' })).toBeVisible();
        await campo.press('Escape');
      });

      await test.step('cria o primeiro projeto: o quadro abre com as três raias, o título recebe o foco e a lista o seleciona', async () => {
        await criar(nomeA);
        await expect(page).toHaveURL(new RegExp(`/kanban/${ids[0]}$`));
        for (const raia of ['A fazer', 'Fazendo', 'Feito']) await expect(page.getByRole('region', { name: raia })).toBeVisible();
      });

      await test.step('nome repetido (outra caixa) é recusado pelo servidor e não cria', async () => {
        await abrirNovoProjeto();
        await campo.pressSequentially(nomeA.toUpperCase(), { delay: 30 });
        await campo.press('Enter');
        await expect(page.getByRole('alert').filter({ hasText: 'Já existe um projeto com esse nome' })).toBeVisible();
        await campo.press('Escape');
        await noMenu(() => expect(link(nomeA)).toHaveCount(1));
      });

      await test.step('cria o segundo projeto e um cartão em cada um', async () => {
        await criar(nomeB);
        const cartaoB = `Cartão B ${sufixo}`;
        await criarCartao(cartaoB);
        await irPara(nomeA);
        await expect(titulo(nomeA)).toBeVisible();
        await criarCartao(`Cartão A ${sufixo}`);
        await expect(page.getByRole('button', { name: cartaoB })).toHaveCount(0);
        await noMenu(() => expect(link(nomeB)).toHaveText(/1$/));
      });

      await test.step('o lápis e a lixeira do projeto estão à vista sem hover', async () => {
        await page.mouse.move(0, 0);
        await expect(menuDoProjeto).toBeVisible();
        await expect(page.locator('.project-delete-button')).toBeVisible();
        await expect(menuDoProjeto).toBeEnabled();
      });

      await test.step('renomeia pelo título: o nome muda no título e na lista, o foco volta ao lápis e continua depois de recarregar', async () => {
        await menuDoProjeto.click();
        const entrada = page.getByRole('textbox', { name: 'Nome do projeto' });
        await expect(entrada).toBeFocused();
        await entrada.fill('');
        await entrada.pressSequentially(renomeado, { delay: 60 });
        await entrada.press('Enter');
        await expect(entrada).toBeHidden();
        await expect(titulo(renomeado)).toBeVisible();
        await expect(menuDoProjeto).toBeFocused();
        await noMenu(async () => {
          await expect(link(renomeado)).toBeVisible();
          await expect(link(nomeA)).toHaveCount(0);
        });
        await page.reload();
        await expect(titulo(renomeado)).toBeVisible();
        await noMenu(() => expect(link(renomeado)).toHaveAttribute('aria-current', 'page'));
      });

      await test.step('exclui o segundo projeto: o modal diz o que some, Esc cancela e confirmar leva ao projeto anterior com o foco no título', async () => {
        const lixeira = page.locator('.project-delete-button');
        await irPara(nomeB);
        await expect(titulo(nomeB)).toBeVisible();
        await lixeira.click();
        const aviso = page.getByRole('alertdialog');
        await expect(aviso).toContainText(`Excluir o projeto “${nomeB}”?`);
        await expect(aviso).toContainText('Somem junto 3 raias e 1 cartão. Isso não pode ser desfeito.');
        await expect(aviso.getByRole('button', { name: 'Cancelar' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(aviso).toBeHidden();
        await expect(lixeira).toBeFocused();
        await noMenu(() => expect(link(nomeB)).toHaveCount(1));
        await lixeira.click();
        await aviso.getByRole('button', { name: 'Excluir projeto' }).click();
        await expect(page).toHaveURL(new RegExp(`/kanban/${ids[0]}$`));
        await expect(titulo(renomeado)).toBeFocused();
        await noMenu(() => expect(link(nomeB)).toHaveCount(0));
        await page.goto(`/kanban/${ids[1]}`);
        await expect(page.getByRole('heading', { name: 'Projeto não encontrado' })).toBeVisible();
      });
    } finally {
      for (const id of ids) await request.delete(`/api/kanban/boards/${id}`);
    }
  });

  test('CA-10, CA-12: excluir o último projeto leva ao estado vazio e "Novo projeto" cria de novo', async ({ page }) => {
    // A lista do e2e é compartilhada: o servidor de projetos é simulado, para poder esvaziá-la sem apagar os dados de outros testes.
    const lista = [{ id: 9001, name: 'Único', laneCount: 3, cardCount: 0 }];
    const quadro = { lanes: ['A fazer', 'Fazendo', 'Feito'].map((name, i) => ({ id: 9100 + i, name, cards: [] })) };
    await page.route(/\/api\/kanban\/boards(\/\d+)?$/, async (rota) => {
      const pedido = rota.request();
      const id = Number(/boards\/(\d+)$/.exec(pedido.url())?.[1] ?? 0);
      if (pedido.method() === 'POST') {
        const nome = (pedido.postDataJSON() as { name: string }).name;
        lista.push({ id: 9002, name: nome, laneCount: 3, cardCount: 0 });
        return rota.fulfill({ status: 201, json: lista.at(-1) });
      }
      if (pedido.method() === 'DELETE') {
        lista.splice(lista.findIndex((item) => item.id === id), 1);
        return rota.fulfill({ status: 204 });
      }
      return rota.fulfill({ json: id ? quadro : lista });
    });
    await page.goto('/kanban/9001');
    await expect(page.getByRole('heading', { level: 2, name: 'Único' })).toBeVisible();

    await test.step('exclui o único projeto: o estado vazio aparece, sem a barra do quadro', async () => {
      await page.locator('.project-delete-button').click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir projeto' }).click();
      await expect(page).toHaveURL(/\/kanban$/);
      await expect(page.getByText('Crie seu primeiro projeto')).toBeVisible();
      await expect(page.getByRole('group', { name: 'Ações do quadro' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Nova raia/ })).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 2, name: 'Kanban' })).toBeFocused();
    });

    await test.step('"Novo projeto" abre o diálogo com o foco no campo e cria o projeto', async () => {
      await page.getByRole('button', { name: 'Novo projeto', exact: true }).click();
      const campo = page.getByRole('dialog').getByRole('textbox', { name: 'Nome do projeto' });
      await expect(campo).toBeFocused();
      await campo.pressSequentially('Recomeço', { delay: 60 });
      await campo.press('Enter');
      await expect(page).toHaveURL(/\/kanban\/9002$/);
      await expect(page.getByRole('heading', { level: 2, name: 'Recomeço' })).toBeFocused();
      await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
    });
  });

  test.describe('celular (375 px)', () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test('CA-3, CA-5: cria pela gaveta, que fecha e abre o quadro novo, com o ⋯ à vista e de 44 px', async ({ page, request }) => {
      const nome = `Celular ${Date.now()}`;
      let id = 0;
      try {
        await page.goto('/tarefas');
        const botaoMenu = page.getByRole('button', { name: 'Abrir menu' });
        await botaoMenu.click();
        await expect(botaoMenu).toHaveAttribute('aria-expanded', 'true');
        await abrirKanban(page);
        await page.getByRole('menuitem', { name: '+ Novo projeto' }).click();
        const campo = page.getByRole('textbox', { name: 'Nome do projeto' });
        await expect(campo).toBeFocused();
        await campo.pressSequentially(nome, { delay: 60 });
        await campo.press('Enter');
        await expect(page.getByRole('heading', { level: 2, name: nome })).toBeFocused();
        await expect(botaoMenu).toHaveAttribute('aria-expanded', 'false');
        id = Number(new URL(page.url()).pathname.split('/').pop());
        await expect(page.getByRole('region', { name: 'A fazer' })).toBeVisible();
        const menuDoProjeto = page.getByRole('button', { name: 'Renomear projeto' });
        await expect(menuDoProjeto).toBeVisible();
        const caixa = (await menuDoProjeto.boundingBox())!;
        expect(caixa.width).toBeGreaterThanOrEqual(44);
        expect(caixa.height).toBeGreaterThanOrEqual(44);
      } finally {
        if (id) await request.delete(`/api/kanban/boards/${id}`);
      }
    });

    test('CA-12: no estado vazio, "Novo projeto" abre o diálogo com o campo focado', async ({ page }) => {
      await page.route(/\/api\/kanban\/boards$/, (rota) => rota.fulfill({ json: [] }));
      await page.goto('/kanban');
      await expect(page.getByText('Crie seu primeiro projeto')).toBeVisible();
      await page.getByRole('button', { name: 'Novo projeto', exact: true }).click();
      await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toBeFocused();
    });
  });
});
