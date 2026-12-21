import { Logger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { Conta } from '@lista-tarefas/contracts';
import { AppModule } from '../src/app.module.js';
import { StripeGateway } from '../src/assinatura/stripe.gateway.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { resetContas } from './support/db.js';
import { StripeFalso, type Chamada } from './support/stripe-falso.js';

const HORA = 60 * 60 * 1000;
const DIA = 24 * HORA;
const AGORA = new Date('2026-03-10T12:00:00.000Z');
const INDISPONIVEL = { statusCode: 503, message: 'Assinatura indisponível no momento', error: 'Service Unavailable' };
const VARIAVEIS = { STRIPE_SECRET_KEY: 'sk_test_falsa', STRIPE_WEBHOOK_SECRET: 'whsec_falso', STRIPE_PRICE_ID: 'price_teste', APP_URL: 'https://fluxo.teste/' };
const segundos = (data: Date | number) => Math.floor(new Date(data).getTime() / 1000);

describe('checkout e portal da assinatura (TESTE-21)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let falso: StripeFalso;
  let nextIp = 0;
  const original = Object.fromEntries(Object.keys(VARIAVEIS).map((nome) => [nome, process.env[nome]]));

  beforeEach(async () => {
    Object.assign(process.env, VARIAVEIS);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AGORA);
    falso = new StripeFalso();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripeGateway).useValue(falso).compile();
    app = moduleRef.createNestApplication({ logger: false });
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
  /** Conta própria, no grátis (30 dias); `ajustar` é o SQL direto que muda o resto. */
  const conta = async (nome = 'Ana') => {
    const response = await request(server()).post('/api/auth/cadastro')
      .set('x-forwarded-for', `192.0.2.${++nextIp}`)
      .send({ nome, email: `${nome.toLowerCase()}@exemplo.com`, senha: 'segredo-123' })
      .expect(201);
    const cookie = [response.headers['set-cookie'] ?? []].flat()[0]!.split(';')[0]!;
    const { id, gratisAte } = response.body as Conta;
    const post = (url: string) => request(server()).post(url).set('Cookie', cookie);
    return {
      id, nome, gratisAte: new Date(gratisAte),
      checkout: () => post('/api/assinatura/checkout'),
      portal: () => post('/api/assinatura/portal'),
      post,
      ajustar: (data: object) => prisma.user.update({ where: { id }, data }),
      linha: () => prisma.user.findUniqueOrThrow({ where: { id } }),
    };
  };
  type Quem = Awaited<ReturnType<typeof conta>>;
  const gratisEm = (quem: Quem, ms: number) => quem.ajustar({ gratisAte: new Date(AGORA.getTime() + ms) });

  it('CA-1: no grátis com mais de 48 h pela frente, o checkout vai com trial_end igual a gratisAte e as voltas do app', async () => {
    const ana = await conta();
    const response = await ana.checkout().expect(200);

    expect(response.body).toEqual({ url: 'https://checkout.stripe.test/c?sessao=cs_falsa_1' });
    expect(falso.clientesCriados).toHaveLength(1);
    expect(falso.checkouts).toEqual([{
      clienteId: falso.clientesCriados[0]!.id,
      contaId: ana.id,
      precoId: 'price_teste',
      trialEnd: segundos(ana.gratisAte),
      sucessoUrl: 'https://fluxo.teste/assinatura?retorno=ok',
      cancelUrl: 'https://fluxo.teste/assinatura?retorno=cancelado',
    }]);
    // O cliente nasce com os dados da conta e a chave que impede um segundo.
    expect(falso.clientesCriados[0]).toMatchObject({
      novo: { nome: 'Ana', email: 'ana@exemplo.com', contaId: ana.id }, chave: `fluxo-cliente-${ana.id}`,
    });
  });

  it('CA-2: com menos de 48 h de grátis, o trial_end vai para 48 h e 5 min à frente', async () => {
    const ana = await conta();
    await gratisEm(ana, 10 * HORA);
    await ana.checkout().expect(200);
    expect(falso.checkouts[0]!.trialEnd).toBe(segundos(AGORA.getTime() + 48 * HORA + 5 * 60_000));

    // Com 48 h e 2 min a Stripe ainda recusaria depois da demora do pedido: também vai para 48 h e 5 min.
    await gratisEm(ana, 48 * HORA + 2 * 60_000);
    await ana.checkout().expect(200);
    expect(falso.checkouts[1]!.trialEnd).toBe(segundos(AGORA.getTime() + 48 * HORA + 5 * 60_000));

    // Com mais que isso, vale o fim do grátis.
    await gratisEm(ana, 50 * HORA);
    await ana.checkout().expect(200);
    expect(falso.checkouts[2]!.trialEnd).toBe(segundos(AGORA.getTime() + 50 * HORA));
  });

  it('CA-3: com o grátis vencido, a sessão vai sem trial_end', async () => {
    const ana = await conta();
    await gratisEm(ana, -DIA);
    await ana.checkout().expect(200);
    expect(falso.checkouts).toHaveLength(1);
    expect(falso.checkouts[0]!.trialEnd).toBeUndefined();
    expect(falso.checkouts[0]!.sucessoUrl).toBe('https://fluxo.teste/assinatura?retorno=ok');
    // O grátis que acaba neste instante também já venceu.
    await gratisEm(ana, 0);
    await ana.checkout().expect(200);
    expect(falso.checkouts[1]!.trialEnd).toBeUndefined();
  });

  it('CA-4: dois pedidos ao mesmo tempo e mais um depois criam um cliente só e deixam só a sessão mais nova aberta', async () => {
    const ana = await conta();
    const [a, b] = await Promise.all([ana.checkout(), ana.checkout()]);
    expect([a.status, b.status]).toEqual([200, 200]);
    await ana.checkout().expect(200);

    expect(falso.clientesCriados).toHaveLength(1);
    expect((await ana.linha()).stripeCustomerId).toBe(falso.clientesCriados[0]!.id);
    expect(falso.checkouts.map(({ clienteId }) => clienteId)).toEqual(Array(3).fill(falso.clientesCriados[0]!.id));
    expect(falso.abertas).toEqual(['cs_falsa_3']);
    expect(falso.expiradas).toEqual(['cs_falsa_1', 'cs_falsa_2']);
  });

  describe('CA-5: quem já tem assinatura que dá acesso recebe 409 e nenhuma sessão é criada', () => {
    const CONFLITO = { statusCode: 409, message: 'Você já tem uma assinatura', error: 'Conflict' };
    const dentro = { assinaturaAte: new Date(AGORA.getTime() + 10 * DIA), stripeCustomerId: 'cus_do_banco' };

    it.each<[string, object]>([
      ['ativa', { assinaturaStatus: 'active' }],
      ['pendente', { assinaturaStatus: 'past_due' }],
      ['cancelando', { assinaturaStatus: 'active', assinaturaCancelada: true }],
    ])('CA-5: no banco: %s', async (_situacao, dados) => {
      const ana = await conta();
      await gratisEm(ana, -DIA);
      await ana.ajustar({ ...dentro, ...dados });

      const response = await ana.checkout().expect(409);
      expect(response.body).toEqual(CONFLITO);
      expect(falso.checkouts).toEqual([]);
      expect(falso.expiradas).toEqual([]);
    });

    it.each(['active', 'trialing', 'past_due'])('CA-5: na Stripe, sem o webhook ter chegado: %s', async (status) => {
      const ana = await conta();
      await ana.ajustar({ stripeCustomerId: 'cus_da_stripe' });
      falso.assinaturas['cus_da_stripe'] = [{ id: 'sub_1', status: 'canceled' }, { id: 'sub_2', status }];

      const response = await ana.checkout().expect(409);
      expect(response.body).toEqual(CONFLITO);
      expect(falso.checkouts).toEqual([]);
      expect(falso.abertas).toEqual([]);
    });

    it('CA-5: conta isenta, sem assinatura, também recebe 409 e nenhuma sessão', async () => {
      const ana = await conta();
      await ana.ajustar({ isento: true });

      const response = await ana.checkout().expect(409);
      expect(response.body).toEqual(CONFLITO);
      expect(falso.clientesCriados).toEqual([]);
      expect(falso.checkouts).toEqual([]);
    });

    it('CA-5: assinatura encerrada na Stripe não impede assinar de novo', async () => {
      const ana = await conta();
      await ana.ajustar({ stripeCustomerId: 'cus_da_stripe' });
      falso.assinaturas['cus_da_stripe'] = [{ id: 'sub_1', status: 'canceled' }];
      await ana.checkout().expect(200);
      expect(falso.checkouts).toHaveLength(1);
    });
  });

  it('CA-6: o portal vai com a volta para /tarefas; sem cliente Stripe, 409', async () => {
    const ana = await conta();
    const sem = await ana.portal().expect(409);
    expect(sem.body).toEqual({ statusCode: 409, message: 'Não há assinatura para gerenciar', error: 'Conflict' });
    expect(falso.portais).toEqual([]);

    await ana.ajustar({ stripeCustomerId: 'cus_da_ana' });
    const response = await ana.portal().expect(200);
    expect(response.body).toEqual({ url: 'https://portal.stripe.test/p?cliente=cus_da_ana' });
    expect(falso.portais).toEqual([{ clienteId: 'cus_da_ana', retornoUrl: 'https://fluxo.teste/tarefas' }]);
  });

  describe('CA-7: sem alguma das variáveis, 503 e o resto da API funciona', () => {
    it.each(Object.keys(VARIAVEIS))('CA-7: sem %s', async (nome) => {
      delete process.env[nome];
      const ana = await conta();
      await ana.ajustar({ stripeCustomerId: 'cus_da_ana' });

      for (const pedido of [ana.checkout(), ana.portal()]) {
        const response = await pedido.expect(503);
        expect(response.body).toEqual(INDISPONIVEL);
      }
      expect(falso.clientesCriados).toEqual([]);
      expect(falso.checkouts).toEqual([]);
      expect(falso.portais).toEqual([]);
      await ana.post('/api/todos').send({ title: 'segue funcionando', plannedDate: '2026-03-10' }).expect(201);
      await request(server()).get('/api/health').expect(200);
    });
  });

  it('CA-8: a conta em leitura pede checkout e portal sem receber 402; sem sessão, 401', async () => {
    const ana = await conta();
    await ana.ajustar({ gratisAte: new Date(AGORA.getTime() - DIA), stripeCustomerId: 'cus_da_ana' });
    await ana.post('/api/todos').send({ title: 'barrada', plannedDate: '2026-03-10' }).expect(402);

    await ana.checkout().expect(200);
    await ana.portal().expect(200);

    for (const rota of ['checkout', 'portal']) {
      await request(server()).post(`/api/assinatura/${rota}`).expect(401);
    }
    expect(falso.checkouts).toHaveLength(1);
  });

  describe('CA-9: com a Stripe fora do ar, 503 com o motivo no log e a próxima tentativa funciona', () => {
    it.each<Chamada>(['criarCliente', 'assinaturasDoCliente', 'sessoesAbertas', 'criarCheckout'])('CA-9: no checkout, em %s', async (chamada) => {
      const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const ana = await conta();
      await ana.ajustar(chamada === 'criarCliente' ? {} : { stripeCustomerId: 'cus_da_ana' });
      falso.falhar = chamada;

      const response = await ana.checkout().expect(503);
      expect(response.body).toEqual(INDISPONIVEL);
      expect(JSON.stringify(response.body)).not.toContain('fora do ar');
      expect(log).toHaveBeenCalledWith(expect.stringContaining(`Stripe fora do ar (${chamada})`));
      expect(falso.checkouts).toEqual([]);
      // Falhou antes de guardar o cliente: a conta continua sem ele.
      if (chamada === 'criarCliente') expect((await ana.linha()).stripeCustomerId).toBeNull();

      falso.falhar = null;
      await ana.checkout().expect(200);
      expect(falso.checkouts).toHaveLength(1);
    });

    it('CA-9: no portal', async () => {
      const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const ana = await conta();
      await ana.ajustar({ stripeCustomerId: 'cus_da_ana' });
      falso.falhar = 'criarPortal';

      const response = await ana.portal().expect(503);
      expect(response.body).toEqual(INDISPONIVEL);
      expect(log).toHaveBeenCalledWith(expect.stringContaining('Stripe fora do ar (criarPortal)'));

      falso.falhar = null;
      await ana.portal().expect(200);
    });
  });
});
