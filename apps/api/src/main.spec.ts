import { NestFactory } from '@nestjs/core';

vi.mock('./app.module.js', () => ({ AppModule: class AppModule {} }));
vi.mock('./configure-app.js', () => ({ configureApp: vi.fn() }));

describe('main.ts', () => {
  it('CA-9: cria o app com rawBody: true, sem o qual o webhook da Stripe não confere a assinatura', async () => {
    const app = { listen: vi.fn().mockResolvedValue(undefined) };
    const criar = vi.spyOn(NestFactory, 'create').mockResolvedValue(app as never);

    await import('./main.js');

    expect(criar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ rawBody: true }));
    expect(app.listen).toHaveBeenCalledOnce();
  });
});
