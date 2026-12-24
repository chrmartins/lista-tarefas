import { expect, test, type Page } from '@playwright/test';
import { contaNova, ipUnico } from './conta.js';

test.use({ extraHTTPHeaders: ipUnico(), viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

/** Nada passa da largura da tela: nem a página rola de lado, nem um controle fica para fora. */
async function cabeNaTela(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const controles = page.locator('main input, main button, main a');
  expect(await controles.count()).toBeGreaterThan(0);
  for (const controle of await controles.all()) {
    const caixa = (await controle.boundingBox())!;
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(375);
  }
}

test('CA-11: a 375 px as duas telas cabem sem rolagem lateral e o cadastro se completa', async ({ page }) => {
  const conta = contaNova();
  await page.goto('/entrar');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  await cabeNaTela(page);
  await page.getByRole('button', { name: 'Entrar' }).tap();
  await expect(page.getByText('Informe sua senha')).toBeVisible();
  await cabeNaTela(page);

  await page.getByRole('link', { name: 'Criar conta' }).tap();
  await expect(page).toHaveURL(/\/cadastro$/);
  await page.getByRole('button', { name: 'Criar conta' }).tap();
  await expect(page.getByText('Informe seu nome')).toBeVisible();
  await cabeNaTela(page);

  await page.getByLabel('Nome').fill(conta.nome);
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: true }).fill(conta.senha);
  // O olho fica dentro do campo, com 44 px no toque, e o que está no centro dele é ele mesmo.
  const olho = page.getByRole('button', { name: 'Mostrar senha' });
  const caixa = (await olho.boundingBox())!;
  const campo = (await page.getByLabel('Senha', { exact: true }).boundingBox())!;
  expect(caixa.width).toBeGreaterThanOrEqual(44);
  expect(caixa.height).toBeGreaterThanOrEqual(44);
  expect(caixa.x).toBeGreaterThanOrEqual(campo.x);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(campo.x + campo.width);
  expect(caixa.y).toBeGreaterThanOrEqual(campo.y);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(campo.y + campo.height);
  await olho.tap();
  await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('type', 'text');

  await page.getByRole('button', { name: 'Criar conta' }).tap();
  await expect(page).toHaveURL(/\/tarefas$/);
  expect((await page.request.get('/api/auth/eu')).status()).toBe(200);
});

/** Contraste entre o texto do botão e o fundo do cartão atrás dele (o botão enviando é transparente). */
async function textoDoBotao(page: Page, name: string) {
  return page.getByRole('button', { name }).evaluate((botao) => {
    const luminancia = (cor: string) => {
      const [r, g, b] = cor.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((canal) => {
        const c = canal / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const estilo = getComputedStyle(botao);
    const fundo = getComputedStyle(botao.closest('[data-slot="card"]')!).backgroundColor;
    const [claro, escuro] = [luminancia(estilo.color), luminancia(fundo)].sort((a, b) => b - a);
    return { cor: estilo.color, opacidade: estilo.opacity, contraste: (claro! + 0.05) / (escuro! + 0.05) };
  });
}

for (const colorScheme of ['dark', 'light'] as const) {
  test(`CA-6: no tema ${colorScheme}, o botão enviando parece desabilitado e continua legível`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    // A resposta nunca chega: o envio fica em andamento.
    await page.route('**/api/auth/entrar', () => {});
    await page.goto('/entrar');
    const botao = page.getByRole('button', { name: 'Entrar' });
    await expect(botao).toBeEnabled();
    const ativo = await textoDoBotao(page, 'Entrar');
    await page.getByLabel('E-mail').fill(contaNova().email);
    await page.getByLabel('Senha', { exact: true }).fill('senha-segura');
    await botao.tap();
    await expect(botao).toBeDisabled();
    const enviando = await textoDoBotao(page, 'Entrar');
    expect(enviando.cor).not.toBe(ativo.cor);
    expect(enviando.opacidade).toBe('1');
    expect(enviando.contraste).toBeGreaterThanOrEqual(3);
  });
}
