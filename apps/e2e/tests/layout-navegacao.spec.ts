import { expect } from '@playwright/test';
import { test } from './conta.js';
import { criarProjeto, quadroDe, quadroUrl } from './projetos.js';

// O que só o navegador prova no layout: barra lateral no desktop e gaveta no celular.

const menu = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Principal' });
const botao = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Abrir menu' });


// Quem está no topo em cada ponto da janela, medido com a página rolada.
const rolar = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const espaco = document.createElement('div');
    espaco.style.height = '3000px';
    document.querySelector('main')!.append(espaco);
    window.scrollTo(0, 1500);
  });
const noTopo = (page: import('@playwright/test').Page, x: number, y: number) =>
  page.evaluate(
    ([px, py]) => {
      const el = document.elementFromPoint(px, py);
      return {
        naGaveta: !!el?.closest('nav[aria-label="Principal"]'),
        noCabecalho: !!el?.closest('header'),
        noFundo: !!el?.closest('.app-backdrop'),
      };
    },
    [x, y],
  );

test.describe('desktop (1280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('CA-6: a barra lateral fica visível e não existe o botão de abrir menu', async ({ page }) => {
    await page.goto('/tarefas');
    await expect(menu(page)).toBeVisible();
    await expect(menu(page).getByRole('link', { name: 'Kanban' })).toBeVisible();
    await expect(menu(page).getByRole('link', { name: 'Mural' })).toBeVisible();
    await expect(botao(page)).toHaveCount(0);
    await expect(botao(page)).toBeHidden();
  });

  for (const rota of ['/tarefas', '/kanban', '/mural']) {
    test(`CA-13: em ${rota} a barra vai do fim do cabeçalho ao fim da janela, parada ao rolar, sem cantos arredondados`, async ({ page }) => {
      await page.goto(rota);
      await expect(menu(page)).toBeVisible();
      const altura = (await page.getByRole('banner').boundingBox())!.height;
      const janela = 800;
      const medida = async () => (await menu(page).boundingBox())!;

      const antes = await medida();
      expect(Math.abs(antes.height - (janela - altura)), `altura da barra ${antes.height} (janela − cabeçalho = ${janela - altura})`).toBeLessThanOrEqual(1);
      expect(Math.abs(antes.y - altura), 'a barra começa no fim do cabeçalho').toBeLessThanOrEqual(1);

      // Rola a página (com espaço de sobra) e a barra continua do tamanho certo, à vista.
      await page.evaluate(() => {
        const espaco = document.createElement('div');
        espaco.style.height = '3000px';
        document.querySelector('main')!.append(espaco);
        window.scrollTo(0, 1500);
      });
      const depois = await medida();
      expect(Math.abs(depois.height - (janela - altura)), 'altura depois de rolar').toBeLessThanOrEqual(1);
      expect(depois.y, 'a barra fica à vista ao rolar').toBeGreaterThanOrEqual(-1);
      expect(depois.y + depois.height, 'a barra fica à vista ao rolar').toBeLessThanOrEqual(janela + 1);

      const estilo = await menu(page).evaluate((nav) => {
        const cs = getComputedStyle(nav);
        const sonda = document.createElement('div');
        sonda.style.background = 'var(--color-backdrop)';
        sonda.style.color = 'var(--color-separator)';
        document.body.append(sonda);
        const backdrop = getComputedStyle(sonda).backgroundColor;
        const surface = getComputedStyle(sonda).color;
        sonda.remove();
        return { position: cs.position, fundo: cs.backgroundColor, backdrop, surface, linha: [cs.borderRightWidth, cs.borderRightColor], raios: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius] };
      });
      expect(estilo.position).toBe('sticky');
      expect(estilo.fundo, 'barra com o fundo da página').toBe(estilo.backdrop);
      expect(estilo.linha, 'linha azul fina separa a barra do conteúdo').toEqual(['1px', estilo.surface]);
      expect(estilo.raios).toEqual(['0px', '0px', '0px', '0px']);
    });
  }

  test('CA-16: rolado, um ponto sobre o cabeçalho cai no cabeçalho e não no conteúdo', async ({ page }) => {
    await page.goto('/tarefas');
    await expect(menu(page)).toBeVisible();
    await rolar(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    expect(await noTopo(page, 900, 10)).toMatchObject({ noCabecalho: true });
  });

  test('CA-14: a marca "Fluxo" no título e o texto dos itens da barra começam no mesmo x', async ({ page }) => {
    await page.goto('/tarefas');
    await expect(menu(page)).toBeVisible();
    const xTexto = (alvo: import('@playwright/test').Locator) =>
      alvo.evaluate((el) => {
        const faixa = document.createRange();
        faixa.selectNodeContents(el);
        return faixa.getBoundingClientRect().x;
      });
    const titulo = await xTexto(page.getByRole('heading', { level: 1, name: 'Fluxo' }));
    const item = await xTexto(menu(page).getByRole('link', { name: 'Tarefas' }));
    expect(Math.abs(titulo - item), `título em ${titulo}, item em ${item}`).toBeLessThanOrEqual(1);
  });
});

test.describe('janela baixa (1280 x 450)', () => {
  test.use({ viewport: { width: 1280, height: 450 } });

  for (const rota of ['/tarefas', '/kanban']) {
    test(`CA-16: em ${rota}, ao rolar até o fim, o cabeçalho fica em y = 0 e a barra vai do fim do cabeçalho ao fim da janela`, async ({ page }) => {
      await page.goto(rota);
      await expect(menu(page)).toBeVisible();
      await page.evaluate(() => {
        const espaco = document.createElement('div');
        espaco.style.height = '3000px';
        document.querySelector('main')!.append(espaco);
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
      const cabecalho = (await page.getByRole('banner').boundingBox())!;
      const barra = (await menu(page).boundingBox())!;
      expect(cabecalho.y, 'o cabeçalho fica no topo da janela').toBeCloseTo(0, 0);
      expect(Math.abs(barra.y - (cabecalho.y + cabecalho.height)), `a barra começa em ${barra.y}, o cabeçalho termina em ${cabecalho.y + cabecalho.height}`).toBeLessThanOrEqual(1);
      expect(Math.abs(barra.y + barra.height - 450), `a barra termina em ${barra.y + barra.height}, a janela em 450`).toBeLessThanOrEqual(1);
    });
  }
});

test.describe('celular (375 px)', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/tarefas');
    // O status só aparece como "ok" depois da hidratação.
    await expect(page.getByText('API: ok')).toBeVisible();
  });

  test('CA-7: a barra sai da tela, o botão abre a gaveta e o foco entra nela', async ({ page }) => {
    await expect(menu(page)).toBeHidden();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
    await botao(page).click();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(menu(page)).toBeVisible();
    await expect(menu(page).getByRole('link', { name: 'Tarefas' })).toBeFocused();
    await expect.poll(async () => (await menu(page).boundingBox())?.x).toBeGreaterThanOrEqual(0);
  });

  test('CA-8: Esc fecha a gaveta e o foco volta ao botão', async ({ page }) => {
    await botao(page).click();
    await expect(menu(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(botao(page)).toBeFocused();
  });

  test('CA-8: um toque no fundo fecha a gaveta e o foco volta ao botão', async ({ page }) => {
    await botao(page).click();
    await expect(menu(page)).toBeVisible();
    await page.mouse.click(360, 400);
    await expect(menu(page)).toBeHidden();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(botao(page)).toBeFocused();
  });

  test('CA-9: escolher "Kanban" na gaveta fecha e abre /kanban', async ({ page, request }) => {
    await criarProjeto(request);
    await botao(page).click();
    await menu(page).getByRole('link', { name: 'Kanban', exact: true }).click();
    // `/kanban` abre o primeiro projeto.
    await expect(page).toHaveURL(/\/kanban\/\d+$/);
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toBeVisible();
    await expect(menu(page)).toBeHidden();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('CA-5: escolher um projeto na gaveta abre /kanban/<id>, fecha a gaveta e devolve o foco ao botão do menu', async ({ page, request }) => {
    const projeto = await criarProjeto(request, 'Gaveta');
    await page.reload();
    await botao(page).click();
    await menu(page).getByRole('button', { name: 'Projetos' }).click();
    await menu(page).getByRole('link', { name: projeto.name }).click();
    await expect(page).toHaveURL(new RegExp(`/kanban/${projeto.id}$`));
    await expect(page.getByRole('heading', { level: 2, name: projeto.name })).toBeVisible();
    await expect(menu(page)).toBeHidden();
    await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(botao(page)).toBeFocused();
  });

  test('CA-10: com a gaveta fechada, o Tab nunca para num link da barra', async ({ page }) => {
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      const foco = await page.evaluate(() => document.activeElement?.closest('nav[aria-label="Principal"]') !== null);
      expect(foco, `Tab ${i + 1} parou na barra lateral`).toBe(false);
    }
  });

  test('CA-16: com a gaveta aberta e a página rolada, a gaveta e o fundo escurecido ficam acima do cabeçalho', async ({ page }) => {
    await rolar(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    await botao(page).click();
    await expect(menu(page)).toBeVisible();
    await expect.poll(async () => (await menu(page).boundingBox())?.x).toBeGreaterThanOrEqual(0);
    // Canto superior esquerdo: sobre o cabeçalho, mas é a gaveta que está por cima.
    expect(await noTopo(page, 10, 10)).toMatchObject({ naGaveta: true, noCabecalho: false });
    // À direita da gaveta (gaveta tem 18 rem = 288 px): o fundo escurecido cobre o cabeçalho.
    expect(await noTopo(page, 340, 10)).toMatchObject({ noFundo: true, noCabecalho: false });
  });
});

test.describe('quadro no celular (375 px)', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  test('CA-5: o quadro rola na horizontal, raia a raia, e a página não rola de lado', async ({ page, request }) => {
    await page.goto(quadroUrl(await criarProjeto(request)));
    await expect(page.getByRole('region', { name: 'Feito' })).toBeVisible();
    const quadro = page.locator('.kanban-board');
    const medidas = () => quadro.evaluate((el) => ({
      pagina: document.documentElement.scrollWidth,
      janela: window.innerWidth,
      largura: el.scrollWidth,
      visivel: el.clientWidth,
      esquerda: el.scrollLeft,
      inicios: [...el.querySelectorAll(':scope > section')].map((raia) => (raia as HTMLElement).offsetLeft - (el as HTMLElement).offsetLeft),
    }));
    const antes = await medidas();
    expect(antes.pagina, 'a página não ganha rolagem de lado').toBe(antes.janela);
    expect(antes.largura, 'o quadro é mais largo que a janela').toBeGreaterThan(antes.visivel);

    // Gesto de toque da direita para a esquerda sobre o quadro.
    const caixa = (await quadro.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    const y = caixa.y + 40;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y }] });
    for (let x = 300; x >= 150; x -= 15) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await expect.poll(async () => (await medidas()).esquerda).toBeGreaterThan(0);
    // Assenta no início de uma raia (a rolagem com snap termina sozinha).
    await expect.poll(async () => {
      const m = await medidas();
      return m.inicios.some((inicio) => Math.abs(inicio - m.esquerda) <= 1);
    }).toBe(true);
    const depois = await medidas();
    expect(depois.pagina).toBe(depois.janela);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});

test.describe('arrastar cartão no celular (375 px, toque por CDP)', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  // O toque é simulado pelo protocolo do navegador (`Input.dispatchTouchEvent`); em aparelho de verdade ninguém conferiu.
  async function comCartao(page: import('@playwright/test').Page, request: import('@playwright/test').APIRequestContext, usar: (cartao: { titulo: string; id: number }) => Promise<void>) {
    const projeto = await criarProjeto(request);
    const quadro = await quadroDe(request, projeto.id);
    const titulo = `Toque ${Date.now()}`;
    const aFazer = quadro.lanes.find((raia) => raia.name === 'A fazer')!;
    const id = ((await (await request.post(`/api/kanban/lanes/${aFazer.id}/cards`, { data: { title: titulo } })).json()) as { id: number }).id;
    const moves: string[] = [];
    page.on('request', (pedido) => { if (pedido.method() === 'POST' && pedido.url().endsWith('/move')) moves.push(pedido.url()); });
    try {
      await page.goto(quadroUrl(projeto));
      await expect(page.getByRole('button', { name: titulo })).toBeVisible();
      await page.evaluate(() => { (window as unknown as { moves: number }).moves = 0; });
      await usar({ titulo, id });
    } finally {
      page.removeAllListeners('request');
      await request.delete(`/api/kanban/cards/${id}`);
    }
    return moves;
  }

  const tocar = async (cdp: import('@playwright/test').CDPSession, tipo: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: tipo === 'touchEnd' ? [] : [{ x: x!, y: y! }] });

  test('CA-6: o gesto na horizontal sobre um cartão rola só o quadro: nada começa, nada é movido e a página não ganha rolagem de lado', async ({ page, request }) => {
    let moves: string[] = [];
    moves = await comCartao(page, request, async ({ titulo }) => {
      const cartao = page.getByRole('button', { name: titulo });
      await cartao.scrollIntoViewIfNeeded();
      const c = (await cartao.boundingBox())!;
      const quadro = page.locator('.kanban-board');
      const cdp = await page.context().newCDPSession(page);
      const y = c.y + c.height / 2;
      await tocar(cdp, 'touchStart', 300, y);
      for (let x = 300; x >= 120; x -= 15) await tocar(cdp, 'touchMove', x, y);
      // Com o dedo ainda no vidro, passam os 300 ms do "segurar": como o dedo andou mais de 6 px, nada pode começar.
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 450)));
      await expect(page.locator('.kanban-drag-chip')).toHaveCount(0);
      await expect(page.locator('[data-dragging="true"]')).toHaveCount(0);
      await tocar(cdp, 'touchEnd');
      await expect.poll(() => quadro.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      await expect(page.locator('.kanban-drag-chip')).toHaveCount(0);
      await expect(page.locator('[data-dragging="true"]')).toHaveCount(0);
      await expect(page.getByRole('region', { name: 'A fazer' }).getByRole('button', { name: titulo })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'a página ganhou rolagem de lado').toBe(true);
    });
    expect(moves).toEqual([]);
  });

  test('CA-7: segurar e arrastar mostra o sinal de "pego", o dedo não rola o quadro, só a borda; soltar move o cartão', async ({ page, request }) => {
    let moves: string[] = [];
    moves = await comCartao(page, request, async ({ titulo }) => {
      const cartao = page.getByRole('button', { name: titulo });
      await cartao.scrollIntoViewIfNeeded();
      const c = (await cartao.boundingBox())!;
      const quadro = page.locator('.kanban-board');
      const rolagem = () => quadro.evaluate((el) => el.scrollLeft);
      const cdp = await page.context().newCDPSession(page);
      const y = c.y + c.height / 2;
      await tocar(cdp, 'touchStart', 120, y);
      // Parado: depois de ~300 ms o cartão é "pego".
      const linha = page.locator('li[data-card-row]').filter({ hasText: titulo });
      await expect(linha).toHaveAttribute('data-dragging', 'true');
      await expect(page.getByRole('status').filter({ hasText: 'cartão pego' })).toHaveCount(1);
      await expect(page.locator('.kanban-drag-chip')).toContainText(titulo);

      // Andar com o dedo longe das bordas não rola o quadro.
      for (let x = 120; x <= 220; x += 20) await tocar(cdp, 'touchMove', x, y);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(await rolagem()).toBe(0);

      // Perto da borda direita (a menos de 48 px) o quadro rola sozinho.
      await tocar(cdp, 'touchMove', 355, y);
      await expect.poll(rolagem).toBeGreaterThan(300);
      // A rolagem automática para num ponto que depende do tempo: o dedo vai ao meio da raia mais perto do centro da tela
      // (longe das bordas), e não a um x fixo, que às vezes caía no vão de 10 px entre duas raias e nada era movido.
      const alvo = await page.evaluate(() => {
        const centro = window.innerWidth / 2;
        const raias = [...document.querySelectorAll('section[data-lane-id]')].map((raia) => {
          const caixa = raia.getBoundingClientRect();
          const x = Math.min(Math.max((Math.max(caixa.left, 0) + Math.min(caixa.right, window.innerWidth)) / 2, 60), window.innerWidth - 60);
          return { nome: raia.querySelector('h3')?.textContent, x, dentro: caixa.left <= x && caixa.right >= x };
        }).filter((raia) => raia.dentro && raia.nome !== 'A fazer');
        raias.sort((a, b) => Math.abs(a.x - centro) - Math.abs(b.x - centro));
        return raias[0];
      });
      expect(alvo, 'há uma raia de destino à vista').toBeTruthy();
      await tocar(cdp, 'touchMove', alvo!.x, y);
      const raiaSobOdedo = alvo!.nome;
      expect(raiaSobOdedo).not.toBe('A fazer');
      await tocar(cdp, 'touchEnd');
      await expect(page.locator('.kanban-drag-chip')).toHaveCount(0);
      await expect(page.getByRole('region', { name: raiaSobOdedo! }).getByRole('button', { name: titulo })).toBeVisible();
      await expect(page.getByRole('region', { name: 'A fazer' }).getByRole('button', { name: titulo })).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('region', { name: raiaSobOdedo! }).getByRole('button', { name: titulo })).toBeVisible();
    });
    expect(moves).toHaveLength(1);
  });
});

test.describe('esqueleto do quadro (1280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('CA-14: carregando, os três blocos têm a largura e a altura mínima de uma raia real', async ({ page, request }) => {
    const projeto = await criarProjeto(request);
    let liberar: () => void = () => {};
    const segurar = new Promise<void>((resolve) => { liberar = resolve; });
    await page.route(`**/api/kanban/boards/${projeto.id}`, async (route) => {
      await segurar;
      await route.fallback();
    });
    await page.goto(quadroUrl(projeto));
    const blocos = page.locator('[data-slot="lane-skeleton"]');
    await expect(blocos).toHaveCount(3);
    const esqueleto = await blocos.evaluateAll((els) => els.map((el) => ({ w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height })));
    liberar();
    const raia = page.getByRole('region').first();
    await expect(raia).toBeVisible();
    const real = (await raia.boundingBox())!;
    const minimaReal = await raia.evaluate((el) => parseFloat(getComputedStyle(el).minHeight));
    for (const bloco of esqueleto) {
      expect(Math.abs(bloco.w - real.width), `largura ${bloco.w} x ${real.width}`).toBeLessThanOrEqual(1);
      expect(Math.abs(bloco.h - minimaReal), `altura ${bloco.h} x mínima da raia ${minimaReal}`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('cartão com título de 200 letras (375 px)', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('CA-11: o título longo sem espaços quebra dentro da raia, sem estourar a largura nem ser cortado', async ({ page, request }) => {
    const projeto = await criarProjeto(request);
    const quadro = await quadroDe(request, projeto.id);
    const longo = `${Date.now()}`.padEnd(200, 'a');
    await request.post(`/api/kanban/lanes/${quadro.lanes[0].id}/cards`, { data: { title: longo } });

    await page.goto(quadroUrl(projeto));
    const titulo = page.locator('.kanban-card-title', { hasText: longo });
    await expect(titulo).toBeVisible();
    const raia = (await page.locator('section.kanban-lane').filter({ has: titulo }).boundingBox())!;
    const caixa = (await titulo.boundingBox())!;
    // A raia com o título longo tem a mesma largura das outras (um filho largo a alargaria).
    const outra = (await page.getByRole('region', { name: 'Feito' }).boundingBox())!;
    expect(Math.abs(raia.width - outra.width), `raia ${raia.width} px, as outras ${outra.width} px`).toBeLessThanOrEqual(1);
    expect(caixa.x + caixa.width, 'o título passa da raia').toBeLessThanOrEqual(raia.x + raia.width + 1);
    expect(caixa.x).toBeGreaterThanOrEqual(raia.x);
    expect(await titulo.evaluate((el) => el.scrollWidth <= el.clientWidth), 'o título está cortado').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'a página ganhou rolagem de lado').toBe(true);
  });
});

test.describe('menu e confirmação da raia (375 px, toque)', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  test('CA-11: o menu da raia e a confirmação de apagar cabem na largura da tela e os botões têm ao menos 32 px', async ({ page, request }) => {
    const nome = `Raia toque ${Date.now()}`;
    const projeto = await criarProjeto(request);
    const criada = (await (await request.post(`/api/kanban/boards/${projeto.id}/lanes`, { data: { name: nome } })).json()) as { id: number };
    const cartao = (await (await request.post(`/api/kanban/lanes/${criada.id}/cards`, { data: { title: `Cartão ${nome}` } })).json()) as { id: number };
    try {
      await page.goto(quadroUrl(projeto));
      const raia = page.getByRole('region', { name: nome });
      await raia.scrollIntoViewIfNeeded();
      const dentroDaTela = async (alvo: import('@playwright/test').Locator, descricao: string) => {
        const c = (await alvo.boundingBox())!;
        expect(c.x, `${descricao}: esquerda`).toBeGreaterThanOrEqual(0);
        expect(c.x + c.width, `${descricao}: direita`).toBeLessThanOrEqual(375);
        return c;
      };
      const botoesComAlvo = async (alvo: import('@playwright/test').Locator, descricao: string) => {
        for (const botao of await alvo.getByRole('button').all()) {
          const c = (await botao.boundingBox())!;
          expect(c.height, `${descricao}: altura de "${await botao.innerText()}"`).toBeGreaterThanOrEqual(32);
          expect(c.width, `${descricao}: largura de "${await botao.innerText()}"`).toBeGreaterThanOrEqual(32);
        }
      };

      const menu = raia.getByRole('button', { name: 'Ações da raia' });
      await expect(menu).toBeVisible();
      await botoesComAlvo(raia.locator('.kanban-lane-header'), 'cabeçalho da raia');
      await menu.click();
      const painel = raia.locator('.menu-panel');
      await expect(painel).toBeVisible();
      await dentroDaTela(painel, 'menu da raia');
      await botoesComAlvo(painel, 'menu da raia');

      await raia.getByRole('button', { name: 'Apagar raia' }).click();
      const confirmacao = raia.getByRole('alertdialog');
      await expect(confirmacao).toBeVisible();
      await dentroDaTela(confirmacao, 'confirmação');
      await dentroDaTela(confirmacao.getByRole('combobox', { name: 'Mover todos para' }), 'seletor de destino');
      await botoesComAlvo(confirmacao, 'confirmação');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'a página ganhou rolagem de lado').toBe(true);
    } finally {
      await request.delete(`/api/kanban/cards/${cartao.id}`);
      await request.delete(`/api/kanban/lanes/${criada.id}`);
    }
  });
});

test.describe('barra do quadro (1280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('CA-14: a barra fica à direita do título, na mesma linha, com "Nova raia" à esquerda de "Novo cartão"', async ({ page, request }) => {
    const projeto = await criarProjeto(request);
    await page.goto(quadroUrl(projeto));
    const barra = page.getByRole('group', { name: 'Ações do quadro' });
    await expect(barra).toBeVisible();
    const titulo = (await page.getByRole('heading', { level: 2, name: projeto.name }).boundingBox())!;
    const caixa = (await barra.boundingBox())!;
    const raia = (await barra.getByRole('button', { name: /Nova raia/ }).boundingBox())!;
    const cartao = (await barra.getByRole('button', { name: 'Novo cartão' }).boundingBox())!;
    expect(caixa.x).toBeGreaterThanOrEqual(titulo.x + titulo.width);
    expect(Math.abs((caixa.y + caixa.height / 2) - (titulo.y + titulo.height / 2))).toBeLessThanOrEqual(caixa.height / 2);
    expect(raia.x + raia.width).toBeLessThanOrEqual(cartao.x);
    expect(Math.abs(raia.y - cartao.y)).toBeLessThanOrEqual(1);
  });
});

test.describe('barra do quadro (375 px, toque)', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  test('CA-17: a barra desce para baixo do título, os dois botões ficam lado a lado e medem ao menos 44 px', async ({ page, request }) => {
    const projeto = await criarProjeto(request);
    await page.goto(quadroUrl(projeto));
    const barra = page.getByRole('group', { name: 'Ações do quadro' });
    await expect(barra).toBeVisible();
    const titulo = (await page.getByRole('heading', { level: 2, name: projeto.name }).boundingBox())!;
    const caixa = (await barra.boundingBox())!;
    expect(caixa.y).toBeGreaterThanOrEqual(titulo.y + titulo.height);
    const raia = (await barra.getByRole('button', { name: /Nova raia/ }).boundingBox())!;
    const cartao = (await barra.getByRole('button', { name: 'Novo cartão' }).boundingBox())!;
    expect(raia.x + raia.width).toBeLessThanOrEqual(cartao.x);
    expect(Math.abs(raia.y - cartao.y)).toBeLessThanOrEqual(1);
    for (const alvo of [raia, cartao]) {
      expect(alvo.height).toBeGreaterThanOrEqual(44);
      expect(alvo.width).toBeGreaterThanOrEqual(44);
      expect(alvo.x + alvo.width).toBeLessThanOrEqual(375);
    }
  });
});
