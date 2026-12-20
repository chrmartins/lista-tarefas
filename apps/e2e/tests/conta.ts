import { randomInt, randomUUID } from 'node:crypto';
import { test as base } from '@playwright/test';

/**
 * O limite de cadastro e de login vive na api enquanto ela está no ar: cada arquivo usa um IP
 * próprio (`extraHTTPHeaders`; o rewrite do Next repassa) e e-mails únicos.
 */
export const ipUnico = () => ({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });

export const contaNova = () => ({ nome: 'Ana Souza', email: `ana-${randomUUID()}@exemplo.com`, senha: 'senha-segura' });

/**
 * O `test` dos testes do app: cada um entra com uma conta nova, criada pela API, e o cookie dela vale
 * para o `page` e o `request`. Quem testa a falta de sessão usa o `test` do Playwright.
 */
export const test = base.extend({
  storageState: async ({ playwright, baseURL }, use) => {
    const api = await playwright.request.newContext({ baseURL, extraHTTPHeaders: ipUnico() });
    const resposta = await api.post('/api/auth/cadastro', { data: contaNova() });
    if (!resposta.ok()) throw new Error(`não criou a conta do teste: ${resposta.status()}`);
    const estado = await api.storageState();
    await api.dispose();
    await use(estado);
  },
});
