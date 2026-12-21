import { Logger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import Stripe from 'stripe';
import type { Conta } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { type AssinaturaNaStripe, StripeGateway } from '../src/assinatura/stripe.gateway.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas } from './support/db.js';
import { StripeFalso } from './support/stripe-falso.js';

const DIA = 24 * 60 * 60 * 1000;
const AGORA = new Date('2026-03-10T12:00:00.000Z');
const SEGREDO = 'whsec_de_teste';
const VARIAVEIS = { STRIPE_SECRET_KEY: 'sk_test_falsa', STRIPE_WEBHOOK_SECRET: SEGREDO, STRIPE_PRICE_ID: 'price_teste', APP_URL: 'https://fluxo.teste' };
const segundos = (data: Date | number) => Math.floor(new Date(data).getTime() / 1000);
const FIM = new Date(AGORA.getTime() + 20 * DIA);

/** Uma assinatura da Stripe; por padrão ativa, criada há 10 dias, com o período até `FIM`. */
const sub = (dados: Partial<AssinaturaNaStripe> = {}): AssinaturaNaStripe => ({
  id: 'sub_1', status: 'active', criadaEm: segundos(AGORA.getTime() - 10 * DIA),
  cancelaNoFimDoPeriodo: false, cancelaEm: null, fimDoPeriodo: segundos(FIM), ...dados,
});

describe('webhook da Stripe (TESTE-21)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let falso: StripeFalso;
  let nextIp = 0;
  let nextEvento = 0;
  const original = Object.fromEntries(Object.keys(VARIAVEIS).map((nome) => [nome, process.env[nome]]));

  beforeEach(async () => {
    Object.assign(process.env, VARIAVEIS);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AGORA);
    falso = new StripeFalso();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripeGateway).useValue(falso).compile();
    // As mesmas opções de criação do main.ts.
    app = moduleRef.createNestApplication({ logger: false, rawBody: true });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await resetContas();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    for (const [nome, valor] of Object.entries(original)) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
    await app.close();
  });

  const server = () => app.getHttpServer();

  /** Conta no grátis (ou vencido, com `leitura`) e já ligada ao cliente `cus_<nome>` da Stripe. */
  const conta = async (nome = 'Ana', { cliente = true, leitura = false } = {}) => {
    const response = await request(server()).post('/api/auth/cadastro')
      .set('x-forwarded-for', `192.0.2.${++nextIp}`)
      .send({ nome, email: `${nome.toLowerCase()}@exemplo.com`, senha: 'segredo-123' })
      .expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    const { id } = response.body as Conta;
    const clienteId = `cus_${nome.toLowerCase()}`;
    await prisma.user.update({
      where: { id },
      data: { ...(cliente ? { stripeCustomerId: clienteId } : {}), ...(leitura ? { gratisAte: new Date(AGORA.getTime() - DIA) } : {}) },
    });
    return {
      id, clienteId,
      eu: async () => (await request(server()).get('/api/auth/eu').set('Cookie', cookie).expect(200)).body as Conta,
      linha: () => prisma.user.findUniqueOrThrow({ where: { id } }),
      ajustar: (data: object) => prisma.user.update({ where: { id }, data }),
    };
  };
  type Quem = Awaited<ReturnType<typeof conta>>;

  const corpo = (tipo: string, objeto: object, id = `evt_${++nextEvento}`) =>
    JSON.stringify({ id, object: 'event', api_version: '2026-12-16.endive', type: tipo, data: { object: objeto }, created: segundos(AGORA) }, null, 2);
  const assinar = (payload: string, opcoes: { segredo?: string; timestamp?: number } = {}) =>
    Stripe.webhooks.generateTestHeaderString({ payload, secret: opcoes.segredo ?? SEGREDO, ...(opcoes.timestamp ? { timestamp: opcoes.timestamp } : {}) });
  const postar = (payload: string, assinatura?: string) => {
    const pedido = request(server()).post('/api/stripe/webhook').set('Content-Type', 'application/json');
    return (assinatura ? pedido.set('Stripe-Signature', assinatura) : pedido).send(payload);
  };
  /** Um evento assinado como a Stripe o manda. */
  const enviar = (tipo: string, quem: Quem, extra: object = {}, id?: string) => {
    const payload = corpo(tipo, { customer: quem.clienteId, ...extra }, id);
    return postar(payload, assinar(payload));
  };
  const registrados = () => prisma.stripeEvent.count();

  it('CA-1: sem assinatura, com a de outro segredo, velha ou com o corpo alterado, 400 e nada muda', async () => {
    const ana = await conta();
    falso.assinaturas[ana.clienteId] = [sub()];
    const antes = await ana.linha();
    const payload = corpo('customer.subscription.updated', { customer: ana.clienteId });
    const outro = corpo('customer.subscription.updated', { customer: ana.clienteId, extra: 1 });

    const casos: Record<string, request.Test> = {
      'sem Stripe-Signature': postar(payload),
      'cabeçalho sem sentido': postar(payload, 'lixo'),
      'outro segredo': postar(payload, assinar(payload, { segredo: 'whsec_outro' })),
      'assinatura velha': postar(payload, assinar(payload, { timestamp: segundos(AGORA) - 10 * 60 })),
      'corpo alterado': postar(outro, assinar(payload)),
    };
    for (const [caso, pedido] of Object.entries(casos)) {
      const response = await pedido;
      expect(response.status, caso).toBe(400);
    }
    expect(await ana.linha()).toEqual(antes);
    expect(await registrados()).toBe(0);
    expect(falso.consultas).toBe(0);
  });

  describe('CA-2: cada tipo de evento grava o estado atual da Stripe', () => {
    it.each<[string, string, Partial<AssinaturaNaStripe>, string]>([
      ['checkout.session.completed', 'sub_c', { status: 'active' }, 'ativa'],
      ['customer.subscription.created', 'sub_a', { status: 'trialing' }, 'ativa'],
      ['customer.subscription.updated', 'sub_b', { status: 'active' }, 'ativa'],
      ['customer.subscription.deleted', 'sub_d', { status: 'canceled' }, 'leitura'],
      ['invoice.paid', 'sub_e', { status: 'active' }, 'ativa'],
      ['invoice.payment_failed', 'sub_f', { status: 'past_due' }, 'pendente'],
    ])('CA-2: %s', async (tipo, id, dados, situacao) => {
      const ana = await conta('Ana', { leitura: true });
      expect((await ana.eu()).situacao).toBe('leitura');
      falso.assinaturas[ana.clienteId] = [sub({ id, ...dados })];

      await enviar(tipo, ana).expect(200);

      expect(await ana.linha()).toMatchObject({ assinaturaId: id, assinaturaStatus: dados.status, assinaturaCancelada: false, assinaturaAte: FIM });
      const eu = await ana.eu();
      expect(eu.situacao).toBe(situacao);
      expect(eu.assinaturaAte).toBe(FIM.toISOString());
    });
  });

  describe('CA-3: o mesmo evento não grava duas vezes', () => {
    it('CA-3: o repetido responde 200 sem consultar nem gravar de novo', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub()];
      await enviar('customer.subscription.updated', ana, {}, 'evt_repetido').expect(200);
      const gravado = await ana.linha();

      falso.assinaturas[ana.clienteId] = [sub({ status: 'canceled' })];
      await enviar('customer.subscription.updated', ana, {}, 'evt_repetido').expect(200);

      expect(falso.consultas).toBe(1);
      expect(await ana.linha()).toEqual(gravado);
      expect(await registrados()).toBe(1);
    });

    it('CA-3: o mesmo evento chegando ao mesmo tempo é tratado uma vez só', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub()];
      falso.atrasoDasConsultas = [40];

      const respostas = await Promise.all(
        Array.from({ length: 5 }, () => enviar('customer.subscription.updated', ana, {}, 'evt_simultaneo')),
      );

      expect(respostas.map(({ status }) => status)).toEqual([200, 200, 200, 200, 200]);
      expect(falso.consultas).toBe(1);
      expect(await registrados()).toBe(1);
    });
  });

  describe('CA-4: fora de ordem ou simultâneos', () => {
    it('CA-4: dois eventos ao mesmo tempo, com a Stripe mudando no meio: a conta fica com o estado mais novo', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub({ status: 'past_due' })];
      // A primeira consulta demora e a segunda é rápida: sem a trava, a segunda gravaria antes e a primeira, velha, por último.
      falso.atrasoDasConsultas = [150, 0];

      // O pedido só sai quando alguém espera por ele: `Promise.resolve` dispara já.
      const primeiro = Promise.resolve(enviar('invoice.payment_failed', ana, {}, 'evt_a'));
      await vi.waitFor(() => expect(falso.consultas).toBe(1), { timeout: 2000 });
      // O pagamento entra enquanto o primeiro evento ainda espera a resposta da Stripe.
      falso.assinaturas[ana.clienteId] = [sub({ status: 'active' })];
      const segundo = Promise.resolve(enviar('invoice.paid', ana, {}, 'evt_b'));
      expect((await Promise.all([primeiro, segundo])).map(({ status }) => status)).toEqual([200, 200]);

      expect(await ana.linha()).toMatchObject({ assinaturaStatus: 'active' });
      expect(falso.consultas).toBe(2);
    });

    it('CA-4: o deleted da assinatura antiga, depois da nova, deixa a nova', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [
        sub({ id: 'sub_antiga', status: 'canceled', criadaEm: segundos(AGORA.getTime() - 60 * DIA) }),
        sub({ id: 'sub_nova', status: 'active', criadaEm: segundos(AGORA.getTime() - DIA) }),
      ];
      await enviar('customer.subscription.deleted', ana, { id: 'sub_antiga' }).expect(200);
      expect(await ana.linha()).toMatchObject({ assinaturaId: 'sub_nova', assinaturaStatus: 'active' });
    });

    it('CA-4: sem nenhuma que dê acesso, fica a mais recente, qualquer que seja a ordem da lista', async () => {
      const ana = await conta();
      const velha = sub({ id: 'sub_velha', status: 'canceled', criadaEm: segundos(AGORA.getTime() - 60 * DIA) });
      const nova = sub({ id: 'sub_nova', status: 'unpaid', criadaEm: segundos(AGORA.getTime() - 5 * DIA) });
      falso.assinaturas[ana.clienteId] = [nova, velha];
      await enviar('customer.subscription.deleted', ana).expect(200);
      expect(await ana.linha()).toMatchObject({ assinaturaId: 'sub_nova', assinaturaStatus: 'unpaid' });
    });

    it('CA-4: a que dá acesso vale mais que uma encerrada mais recente', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [
        sub({ id: 'sub_encerrada', status: 'canceled', criadaEm: segundos(AGORA.getTime() - DIA) }),
        sub({ id: 'sub_viva', status: 'active', criadaEm: segundos(AGORA.getTime() - 40 * DIA) }),
      ];
      await enviar('customer.subscription.deleted', ana).expect(200);
      expect(await ana.linha()).toMatchObject({ assinaturaId: 'sub_viva', assinaturaStatus: 'active' });
    });

    it('CA-4: com duas que dão acesso, vale a mais recente', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [
        sub({ id: 'sub_nova', status: 'trialing', criadaEm: segundos(AGORA.getTime() - DIA) }),
        sub({ id: 'sub_velha', status: 'active', criadaEm: segundos(AGORA.getTime() - 40 * DIA) }),
      ];
      await enviar('customer.subscription.updated', ana).expect(200);
      expect(await ana.linha()).toMatchObject({ assinaturaId: 'sub_nova', assinaturaStatus: 'trialing' });
    });
  });

  describe('CA-5: cancelamento marcado para o fim do período', () => {
    it('CA-5: cancel_at_period_end dá cancelando, com assinaturaAte no fim do período; retomada volta a ativa', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub({ cancelaNoFimDoPeriodo: true })];
      await enviar('customer.subscription.updated', ana).expect(200);

      expect(await ana.linha()).toMatchObject({ assinaturaStatus: 'active', assinaturaCancelada: true, assinaturaAte: FIM });
      expect(await ana.eu()).toMatchObject({ situacao: 'cancelando', assinaturaAte: FIM.toISOString() });

      falso.assinaturas[ana.clienteId] = [sub({ cancelaNoFimDoPeriodo: false })];
      await enviar('customer.subscription.updated', ana).expect(200);

      expect(await ana.linha()).toMatchObject({ assinaturaCancelada: false, assinaturaAte: FIM });
      expect((await ana.eu()).situacao).toBe('ativa');
    });

    it('CA-5: cancel_at numa data marcada dá cancelando até essa data', async () => {
      const ana = await conta();
      const marcada = new Date(AGORA.getTime() + 5 * DIA);
      falso.assinaturas[ana.clienteId] = [sub({ cancelaEm: segundos(marcada) })];
      await enviar('customer.subscription.updated', ana).expect(200);

      expect(await ana.linha()).toMatchObject({ assinaturaCancelada: true, assinaturaAte: marcada });
      expect(await ana.eu()).toMatchObject({ situacao: 'cancelando', assinaturaAte: marcada.toISOString() });
    });

    it('CA-5: status, cancelamento e data são gravados juntos, por cima do que havia', async () => {
      const ana = await conta('Ana', { leitura: true });
      await ana.ajustar({ assinaturaId: 'sub_velha', assinaturaStatus: 'active', assinaturaCancelada: false, assinaturaAte: new Date(AGORA.getTime() - DIA) });
      falso.assinaturas[ana.clienteId] = [sub({ id: 'sub_1', status: 'trialing', cancelaNoFimDoPeriodo: true })];
      await enviar('customer.subscription.updated', ana).expect(200);

      expect(await ana.linha()).toMatchObject({
        assinaturaId: 'sub_1', assinaturaStatus: 'trialing', assinaturaCancelada: true, assinaturaAte: FIM,
      });
    });
  });

  describe('CA-6: o que não é nosso ou não é tratado', () => {
    it('CA-6: cliente desconhecido responde 200, vai para o log e não muda nada', async () => {
      const ana = await conta();
      const aviso = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
      const antes = await ana.linha();
      const desconhecido = { clienteId: 'cus_ninguem' } as Quem;

      await enviar('customer.subscription.updated', desconhecido).expect(200);

      expect(aviso).toHaveBeenCalledWith(expect.stringContaining('cus_ninguem'));
      expect(await ana.linha()).toEqual(antes);
      expect(await registrados()).toBe(0);
      expect(falso.consultas).toBe(0);
    });

    it('CA-6: tipo não tratado responde 200, vai para o log e não muda nada', async () => {
      const ana = await conta();
      const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      const antes = await ana.linha();

      await enviar('customer.created', ana).expect(200);

      expect(log).toHaveBeenCalledWith(expect.stringContaining('customer.created'));
      expect(await ana.linha()).toEqual(antes);
      expect(await registrados()).toBe(0);
      expect(falso.consultas).toBe(0);
    });

    it('CA-6: o checkout de conta sem cliente gravado é achado pelo client_reference_id, e o cliente passa a ser gravado', async () => {
      const ana = await conta('Ana', { cliente: false });
      falso.assinaturas['cus_novo'] = [sub()];

      await enviar('checkout.session.completed', { clienteId: 'cus_novo' } as Quem, { client_reference_id: String(ana.id) }).expect(200);

      expect(await ana.linha()).toMatchObject({ stripeCustomerId: 'cus_novo', assinaturaId: 'sub_1', assinaturaStatus: 'active' });
    });

    it.each(['9999', 'abc'])('CA-6: client_reference_id %s sem conta correspondente não muda nada', async (referencia) => {
      const ana = await conta('Ana', { cliente: false });
      const antes = await ana.linha();
      await enviar('checkout.session.completed', { clienteId: 'cus_novo' } as Quem, { client_reference_id: referencia }).expect(200);
      expect(await ana.linha()).toEqual(antes);
      expect(await registrados()).toBe(0);
    });

    it('CA-6: client_reference_id só vale no checkout, e uma conta que já tem cliente não o troca', async () => {
      const ana = await conta('Ana', { cliente: false });
      falso.assinaturas['cus_novo'] = [sub()];
      await enviar('customer.subscription.updated', { clienteId: 'cus_novo' } as Quem, { client_reference_id: String(ana.id) }).expect(200);
      expect((await ana.linha()).stripeCustomerId).toBeNull();
    });
  });

  describe('CA-7: falha durante o processamento', () => {
    it('CA-7: a Stripe fora: resposta de erro, id não registrado, e a reentrega grava', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub()];
      falso.falhar = 'assinaturasDoCliente';
      const antes = await ana.linha();

      const falha = await enviar('customer.subscription.updated', ana, {}, 'evt_falha');
      expect(falha.status).toBeGreaterThanOrEqual(500);
      expect(await registrados()).toBe(0);
      expect(await ana.linha()).toEqual(antes);

      falso.falhar = null;
      await enviar('customer.subscription.updated', ana, {}, 'evt_falha').expect(200);
      expect(await registrados()).toBe(1);
      expect(await ana.linha()).toMatchObject({ assinaturaId: 'sub_1', assinaturaStatus: 'active' });
    });

    it('CA-7: o banco falhando: resposta de erro, nada registrado, e a reentrega grava', async () => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub()];
      vi.spyOn(prisma, '$transaction').mockRejectedValueOnce(new Error('banco caiu'));

      const falha = await enviar('customer.subscription.updated', ana, {}, 'evt_banco');
      expect(falha.status).toBeGreaterThanOrEqual(500);
      expect(await registrados()).toBe(0);

      await enviar('customer.subscription.updated', ana, {}, 'evt_banco').expect(200);
      expect(await ana.linha()).toMatchObject({ assinaturaStatus: 'active' });
    });
  });

  describe('CA-8: sem sessão, sem limite e fora do modo leitura', () => {
    it('CA-8: muitos eventos válidos, sem cookie, de uma conta em leitura: todos aceitos', async () => {
      const ana = await conta('Ana', { leitura: true });
      falso.assinaturas[ana.clienteId] = [sub()];
      for (let i = 0; i < 30; i += 1) await enviar('invoice.paid', ana).expect(200);
      expect(await registrados()).toBe(30);
      expect((await ana.eu()).situacao).toBe('ativa');
    });

    it.each(Object.keys(VARIAVEIS))('CA-8: sem %s, 503 e nada muda', async (nome) => {
      const ana = await conta();
      falso.assinaturas[ana.clienteId] = [sub()];
      const antes = await ana.linha();
      delete process.env[nome];

      const response = await enviar('customer.subscription.updated', ana).expect(503);

      expect(response.body).toEqual({ statusCode: 503, message: 'Assinatura indisponível no momento', error: 'Service Unavailable' });
      expect(await ana.linha()).toEqual(antes);
      expect(await registrados()).toBe(0);
    });
  });
});
