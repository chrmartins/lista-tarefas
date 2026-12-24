import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { EmailGateway, EmailGatewayReal } from '../src/email/email.gateway.js';

describe('API sem as variáveis do Resend (e2e)', () => {
  const original = { RESEND_API_KEY: process.env.RESEND_API_KEY, EMAIL_FROM: process.env.EMAIL_FROM };
  let app: INestApplication;
  let gateway: EmailGateway;

  beforeAll(async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    gateway = moduleRef.get(EmailGateway, { strict: false });
  });

  afterAll(async () => {
    await app.close();
    for (const [nome, valor] of Object.entries(original)) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
  });

  it('CA-7: sobe sem RESEND_API_KEY nem EMAIL_FROM, responde 200 em /api/health e registra o gateway de e-mail', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
    expect(gateway).toBeInstanceOf(EmailGatewayReal);
  });
});
