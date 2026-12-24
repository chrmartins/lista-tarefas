import { expect } from '@playwright/test';
import { test } from './conta.js';

test.describe('Jornada: mural', () => {
  test('CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos', async ({ page, request }) => {
    const menu = page.getByRole('navigation', { name: 'Principal' });
    const mural = menu.getByRole('link', { name: 'Mural' });
    const sufixo = Date.now();
    // Três recados de cores diferentes, lado a lado (x crescente), numa faixa só deles (y único por execução).
    const y = 100 + (sufixo % 800);
    const recados = [
      { text: `Ligar para o contador ${sufixo}`, color: 'amarelo', x: 2, y },
      { text: `Ideia: modo foco ${sufixo}`, color: 'ceu', x: 20, y },
      { text: `Comprar presente ${sufixo}`, color: 'pessego', x: 38, y },
    ];

    await test.step('cola três recados pela API', async () => {
      for (const recado of recados) {
        const resposta = await request.post('/api/notes', { data: recado });
        expect(resposta.status()).toBe(201);
      }
    });

    await test.step('abre as Tarefas e vai ao Mural pelo menu lateral, sem recarregar', async () => {
      await page.goto('/tarefas');
      await expect(page.getByText('API: ok')).toBeAttached();
      await expect(menu.locator('.app-nav-link')).toHaveText(['Tarefas', 'Mural', 'Kanban']);
      await page.evaluate(() => { (window as unknown as { marcador: string }).marcador = 'vivo'; });
      await mural.click();
      await expect(page).toHaveURL(/\/mural$/);
      await expect(page.getByRole('heading', { level: 2, name: 'Mural' })).toBeVisible();
      await expect(page.getByText('Arraste os recados para organizar; clique para editar.')).toBeVisible();
      await expect(mural).toHaveAttribute('aria-current', 'page');
      await expect(menu.getByRole('link', { name: 'Tarefas' })).not.toHaveAttribute('aria-current');
      await expect(menu.getByRole('button', { name: 'Kanban' })).not.toHaveAttribute('aria-current');
      expect(await page.evaluate(() => (window as unknown as { marcador?: string }).marcador)).toBe('vivo');
    });

    await test.step('vê os três recados lado a lado, na ordem de x, cada um com a cor salva', async () => {
      const caixas = [];
      for (const recado of recados) {
        const artigo = page.getByRole('article', { name: recado.text });
        await artigo.scrollIntoViewIfNeeded();
        await expect(artigo).toBeVisible();
        await expect(artigo).toHaveAttribute('data-color', recado.color);
        caixas.push((await artigo.boundingBox())!);
      }
      expect(caixas[0].x).toBeLessThan(caixas[1].x);
      expect(caixas[1].x).toBeLessThan(caixas[2].x);
      // Mesma linha salva: a diferença no topo vem só da inclinação de até 2°.
      expect(Math.abs(caixas[0].y - caixas[1].y)).toBeLessThanOrEqual(8);
      // 18rem entre um x e o seguinte (1rem = 12,8 px), com folga para a inclinação.
      expect(Math.abs(caixas[1].x - caixas[0].x - 18 * 12.8)).toBeLessThanOrEqual(8);
    });

    await test.step('recarrega e continua no Mural, com o item marcado', async () => {
      await page.reload();
      await expect(page).toHaveURL(/\/mural$/);
      await expect(page.getByRole('heading', { level: 2, name: 'Mural' })).toBeVisible();
      await expect(mural).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('article', { name: recados[1].text })).toBeAttached();
    });

    const novo = `Levar o lixo ${sufixo}`;
    const editado = `Levar o lixo reciclável ${sufixo}`;
    const salvou = (method: string) => page.waitForResponse((r) => r.url().includes('/api/notes') && r.request().method() === method && r.ok());

    await test.step('CA-1: cola um recado por "+ Novo recado", digitando, e salva com Ctrl+Enter; recarrega e ele continua', async () => {
      await page.getByRole('button', { name: 'Novo recado' }).click();
      const campo = page.getByRole('textbox', { name: 'Texto do recado' });
      await expect(campo).toBeFocused();
      await expect(page.getByRole('toolbar', { name: 'Edição do recado' })).toBeVisible();
      await expect(campo).toBeInViewport();
      await campo.pressSequentially(novo, { delay: 60 });
      const criado = salvou('POST');
      await campo.press('Control+Enter');
      await criado;
      await expect(page.getByRole('button', { name: novo, exact: true })).toBeFocused();
      await page.reload();
      await expect(page.getByRole('article', { name: novo })).toBeAttached();
    });

    await test.step('CA-3 e CA-4: edita o texto e troca a cor pela barra; recarrega e continua', async () => {
      await page.getByRole('button', { name: novo, exact: true }).click();
      const campo = page.getByRole('textbox', { name: 'Texto do recado' });
      await expect(campo).toHaveValue(novo);
      const cor = salvou('PATCH');
      await page.getByRole('toolbar', { name: 'Edição do recado' }).getByRole('button', { name: 'Cor Céu' }).click();
      await cor;
      await campo.fill(editado);
      const texto = salvou('PATCH');
      await page.getByRole('button', { name: 'Pronto' }).click();
      await texto;
      await expect(page.getByRole('button', { name: editado, exact: true })).toBeFocused();
      await page.reload();
      await expect(page.getByRole('article', { name: editado })).toHaveAttribute('data-color', 'ceu');
    });

    await test.step('CA-7: abre o ⋯ pelo teclado, as setas percorrem "Mover para frente", os tamanhos, as cores e "Excluir", e Esc fecha com o foco no ⋯', async () => {
      const artigo = page.getByRole('article', { name: editado });
      const mais = artigo.getByRole('button', { name: 'Ações do recado' });
      await artigo.getByRole('button', { name: editado, exact: true }).focus();
      await page.keyboard.press('Tab');
      await expect(mais).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(mais).toHaveAttribute('aria-expanded', 'true');
      // No DropdownMenu o foco entra no primeiro item e as setas andam entre eles.
      for (const [indice, nome] of ['Mover para frente', 'Pequeno', 'Médio', 'Grande', 'Cor Amarelo', 'Cor Rosa', 'Cor Menta', 'Cor Céu', 'Cor Pêssego', 'Excluir'].entries()) {
        if (indice > 0) await page.keyboard.press('ArrowDown');
        await expect(page.locator('[role^="menuitem"]:focus')).toHaveAccessibleName(nome);
      }
      await page.keyboard.press('Escape');
      await expect(mais).toHaveAttribute('aria-expanded', 'false');
      await expect(mais).toBeFocused();
    });

    const lugar = () => page.getByRole('article', { name: editado }).evaluate((el: HTMLElement) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    const aviso = page.getByRole('status').filter({ hasText: 'Recado excluído.' });

    await test.step('CA-8 e CA-9: exclui pelo ⋯, o aviso aparece e "Desfazer" o traz de volta no mesmo lugar', async () => {
      const antes = await lugar();
      const artigo = page.getByRole('article', { name: editado });
      await artigo.getByRole('button', { name: 'Ações do recado' }).click();
      const excluiu = salvou('DELETE');
      await page.getByRole('menuitem', { name: 'Excluir' }).click();
      await expect(artigo).toHaveCount(0);
      await excluiu;
      await expect(aviso).toBeVisible();
      await expect(page.getByRole('button', { name: 'Novo recado' })).toBeFocused();
      await aviso.getByRole('button', { name: 'Desfazer', exact: true }).click();
      await expect(artigo).toBeVisible();
      await expect(aviso).toHaveCount(0);
      expect(await lugar()).toEqual(antes);
      await expect(artigo).toHaveAttribute('data-color', 'ceu');
      await expect(artigo.getByRole('button', { name: 'Ações do recado' })).toBeFocused();
    });

    await test.step('CA-8: exclui de novo, o aviso some sozinho e, recarregando, o recado não volta', async () => {
      const artigo = page.getByRole('article', { name: editado });
      await artigo.getByRole('button', { name: 'Ações do recado' }).click();
      const excluiu = salvou('DELETE');
      await page.getByRole('menuitem', { name: 'Excluir' }).click();
      await excluiu;
      await expect(aviso).toBeVisible();
      await page.mouse.move(5, 5);
      await expect(aviso).toHaveCount(0, { timeout: 12_000 });
      await page.reload();
      await expect(page.getByRole('article', { name: recados[0].text })).toBeAttached();
      await expect(page.getByRole('article', { name: editado })).toHaveCount(0);
    });

    // 1rem = 12,8 px (raiz a 80%); a página tem 1280 px, então o mural é de mouse e largo (arrasto e alça).
    const rem = 12.8;
    const primeiro = page.getByRole('article', { name: recados[0].text });
    const segundo = page.getByRole('article', { name: recados[1].text });
    const medidas = () => primeiro.evaluate((el: HTMLElement) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    const centro = async (alvo: typeof primeiro) => {
      const caixa = (await alvo.boundingBox())!;
      return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
    };

    await test.step('CA-1: arrasta o primeiro recado com o mouse para cima do segundo; recarrega e ele continua lá, por cima', async () => {
      await primeiro.scrollIntoViewIfNeeded();
      const antes = await medidas();
      const inicio = await centro(primeiro.getByRole('button', { name: recados[0].text, exact: true }));
      await page.mouse.move(inicio.x, inicio.y);
      await page.mouse.down();
      await page.mouse.move(inicio.x + 40, inicio.y + 10, { steps: 4 });
      await expect(primeiro).toHaveAttribute('data-dragging', '');
      const moveu = salvou('PATCH');
      await page.mouse.move(inicio.x + 12 * rem, inicio.y + 2 * rem, { steps: 8 });
      await page.mouse.up();
      const corpo = (await moveu).request().postDataJSON() as { x: number; y: number };
      expect(corpo.x).toBeCloseTo(recados[0].x + 12, 0);
      expect(corpo.y).toBeCloseTo(recados[0].y + 2, 0);
      await expect(primeiro).not.toHaveAttribute('data-dragging');
      await expect(page.getByRole('textbox', { name: 'Texto do recado' })).toHaveCount(0);

      await page.reload();
      await primeiro.scrollIntoViewIfNeeded();
      const depois = await medidas();
      expect(Math.abs(depois.x - antes.x - 12 * rem)).toBeLessThanOrEqual(2);
      expect(Math.abs(depois.y - antes.y - 2 * rem)).toBeLessThanOrEqual(2);
      // Um ponto onde os dois se cobrem: quem aparece é o recado arrastado.
      const alvo = (await segundo.boundingBox())!;
      const noPonto = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('article')?.querySelector('.note-body')?.textContent, { x: alvo.x + 3 * rem, y: alvo.y + 8 * rem });
      expect(noPonto).toBe(recados[0].text);
    });

    const alca = primeiro.getByRole('button', { name: 'Redimensionar recado' });

    await test.step('CA-4: puxa a alça do canto; o recado não sai do lugar e, recarregando, o tamanho novo continua', async () => {
      const antes = await medidas();
      const de = await centro(alca);
      await page.mouse.move(de.x, de.y);
      await page.mouse.down();
      const salvo = salvou('PATCH');
      await page.mouse.move(de.x + 5 * rem, de.y + 3 * rem, { steps: 6 });
      await page.mouse.up();
      expect((await salvo).request().postDataJSON()).toEqual({ width: 19, height: 17 });
      await expect(page.getByRole('textbox', { name: 'Texto do recado' })).toHaveCount(0);
      await page.reload();
      await primeiro.scrollIntoViewIfNeeded();
      const depois = await medidas();
      expect(Math.abs(depois.w - 19 * rem)).toBeLessThanOrEqual(1);
      expect(Math.abs(depois.h - 17 * rem)).toBeLessThanOrEqual(1);
      expect(Math.abs(depois.x - antes.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(depois.y - antes.y)).toBeLessThanOrEqual(1);
    });

    await test.step('CA-5 e CA-7: aumenta pela seta na alça e escolhe "Pequeno" em "Tamanho" no ⋯; recarrega e fica 11 por 11', async () => {
      await alca.focus();
      const seta = salvou('PATCH');
      await page.keyboard.press('ArrowRight');
      expect((await seta).request().postDataJSON()).toEqual({ width: 20, height: 17 });
      await expect(page.getByRole('status').filter({ hasText: 'Recado com 20 por 17' })).toBeAttached();
      const mais = primeiro.getByRole('button', { name: 'Ações do recado' });
      await mais.click();
      const tamanhos = page.getByRole('group', { name: 'Tamanho' });
      await expect(tamanhos.getByRole('menuitemradio', { name: 'Médio' })).toHaveAttribute('aria-checked', 'false');
      const tamanho = salvou('PATCH');
      await tamanhos.getByRole('menuitemradio', { name: 'Pequeno' }).click();
      expect((await tamanho).request().postDataJSON()).toEqual({ width: 11, height: 11 });
      await expect(mais).toBeFocused();
      await page.reload();
      await primeiro.scrollIntoViewIfNeeded();
      const depois = await medidas();
      expect(Math.abs(depois.w - 11 * rem)).toBeLessThanOrEqual(1);
      expect(Math.abs(depois.h - 11 * rem)).toBeLessThanOrEqual(1);
    });

    // No celular (375 px) o mural vira a grade de 2 colunas, na ordem de `position`, e a ordem muda pelo ⋯.
    const grade = page.getByRole('region', { name: 'Mural' }).getByRole('article');
    const ordem = () => grade.evaluateAll((els) => els.map((el) => document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent ?? ''));
    const alvo = recados[2].text;

    await test.step('CA-1: no celular, vê os recados em 2 colunas, cada um quadrado e da largura da coluna', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.reload();
      await expect(page.getByText('Toque num recado para editar; a ordem muda pelo ⋯.')).toBeVisible();
      const [a, b] = [(await grade.nth(0).boundingBox())!, (await grade.nth(1).boundingBox())!];
      expect(b.x, 'o segundo fica à direita do primeiro').toBeGreaterThanOrEqual(a.x + a.width);
      expect(Math.abs(a.y - b.y), 'na mesma linha').toBeLessThanOrEqual(1);
      expect(Math.abs(a.width - a.height), 'quadrado').toBeLessThanOrEqual(1);
      expect(Math.abs(a.width - b.width), 'mesma largura').toBeLessThanOrEqual(1);
    });

    await test.step('CA-5: sobe um recado pelo ⋯, desce de volta e depois o põe no início; recarrega e ele continua primeiro', async () => {
      const artigo = page.getByRole('article', { name: alvo });
      const mais = artigo.getByRole('button', { name: 'Ações do recado' });
      const antes = (await ordem()).indexOf(alvo);
      expect(antes, 'o recado não é o primeiro').toBeGreaterThan(0);
      const moveu = () => page.waitForResponse((r) => r.url().endsWith('/move') && r.ok());

      await mais.scrollIntoViewIfNeeded();
      await mais.click();
      const subiu = moveu();
      await page.getByRole('menuitem', { name: 'Subir' }).click();
      expect((await subiu).request().postDataJSON()).toEqual({ position: antes - 1 });
      expect((await ordem()).indexOf(alvo)).toBe(antes - 1);
      await expect(mais).toBeFocused();
      await expect(page.getByRole('status').filter({ hasText: 'Recado movido para cima' })).toBeAttached();

      await mais.click();
      const desceu = moveu();
      await page.getByRole('menuitem', { name: 'Descer' }).click();
      expect((await desceu).request().postDataJSON()).toEqual({ position: antes });
      expect((await ordem()).indexOf(alvo)).toBe(antes);
      await expect(mais).toBeFocused();

      await mais.click();
      const inicio = moveu();
      await page.getByRole('menuitem', { name: 'Mover para o início' }).click();
      expect((await inicio).request().postDataJSON()).toEqual({ position: 0 });
      await expect(mais).toBeFocused();
      await page.reload();
      await expect(grade.first()).toHaveAccessibleName(alvo);
    });

    await test.step('CA-6: toca em "+ Novo recado", escreve e o recado aparece no início da grade', async () => {
      const outro = `Regar as plantas ${sufixo}`;
      await page.getByRole('button', { name: 'Novo recado' }).click();
      const campo = page.getByRole('textbox', { name: 'Texto do recado' });
      await expect(campo).toBeFocused();
      await expect(grade.first().getByRole('textbox', { name: 'Texto do recado' })).toBeVisible();
      await campo.pressSequentially(outro, { delay: 60 });
      const criado = salvou('POST');
      await page.getByRole('button', { name: 'Pronto' }).click();
      expect((await criado).request().postDataJSON()).toMatchObject({ text: outro, position: 0 });
      await page.reload();
      await expect(grade.first()).toHaveAccessibleName(outro);
      await expect(grade.nth(1)).toHaveAccessibleName(alvo);
    });

    await test.step('CA-5 (ajuste): toca em "+ Novo recado" e em "Pronto" sem escrever; o recado vazio fica e continua depois de recarregar', async () => {
      const outro = `Regar as plantas ${sufixo}`;
      await page.getByRole('button', { name: 'Novo recado' }).click();
      await expect(page.getByRole('textbox', { name: 'Texto do recado' })).toBeFocused();
      const criado = salvou('POST');
      await page.getByRole('button', { name: 'Pronto' }).click();
      expect((await criado).request().postDataJSON()).toMatchObject({ text: '', position: 0 });
      await expect(grade.first()).toHaveAccessibleName('Recado vazio');
      await page.reload();
      await expect(grade.first()).toHaveAccessibleName('Recado vazio');
      await expect(grade.nth(1)).toHaveAccessibleName(outro);
    });
  });
});
