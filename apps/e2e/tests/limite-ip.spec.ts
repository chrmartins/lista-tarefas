import { randomInt, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

// O contador vive na api enquanto ela está no ar: cada execução usa IPs e e-mails próprios.
const ip = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

test('CA-12: pelo endereço da web, o limite por IP conta o último valor do X-Forwarded-For', async ({ request }) => {
  const run = randomUUID();
  const attempt = (index: number, forwarded: string) => request.post('/api/auth/entrar', {
    headers: { 'x-forwarded-for': forwarded },
    data: { email: `${run}-${index}@exemplo.com`, senha: 'senha-errada' },
  });
  const edge = ip();

  for (let index = 0; index < 10; index++) {
    expect((await attempt(index, `${ip()}, ${edge}`)).status()).toBe(401);
  }
  const blocked = await attempt(10, `${ip()}, ${edge}`);
  expect(blocked.status()).toBe(429);
  expect(await blocked.json()).toMatchObject({ message: 'Muitas tentativas. Tente de novo em alguns minutos.' });

  // Mesmo começo, outro final: o rewrite do Next repassou o cabeçalho e conta separado.
  expect((await attempt(11, `${edge}, ${ip()}`)).status()).toBe(401);
});
