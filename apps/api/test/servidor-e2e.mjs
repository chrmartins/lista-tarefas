// Sobe a API compilada (dist) para os testes de tela, com a Stripe trocada por um falso sem rede.
// Só o provedor muda: o código de produção não tem "modo falso". Uso: node test/servidor-e2e.mjs
import { Test } from '@nestjs/testing';
import { AppModule } from '../dist/app.module.js';
import { StripeGateway } from '../dist/assinatura/stripe.gateway.js';
import { configureApp } from '../dist/configure-app.js';

/**
 * As assinaturas que o falso devolve por cliente: vazio até um teste dizer o contrário (POST /falso/assinaturas).
 * O resto não tem estado: o cliente e as URLs dependem só da conta, então testes em paralelo não se atrapalham.
 */
const assinaturas = new Map();

class StripeFalso extends StripeGateway {
  criarCliente(novo) {
    return Promise.resolve(`cus_falso_${novo.contaId}`);
  }
  assinaturasDoCliente(clienteId) {
    return Promise.resolve(assinaturas.get(clienteId) ?? []);
  }
  sessoesAbertas() {
    return Promise.resolve([]);
  }
  expirarSessao() {
    return Promise.resolve();
  }
  criarCheckout({ clienteId }) {
    return Promise.resolve(`https://checkout.stripe.test/c?cliente=${clienteId}`);
  }
  criarPortal(clienteId) {
    return Promise.resolve(`https://portal.stripe.test/p?cliente=${clienteId}`);
  }
}

const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(StripeGateway).useValue(new StripeFalso())
  .compile();
// As mesmas opções de criação do main.ts (rawBody para o webhook).
const app = moduleRef.createNestApplication({ rawBody: true });
configureApp(app);
// Controle só deste servidor de teste (a API de verdade não tem): o teste diz o que a "Stripe" devolve.
app.use('/falso/assinaturas', (request, response) => {
  let texto = '';
  request.on('data', (pedaco) => (texto += pedaco));
  request.on('end', () => {
    const { cliente, assinaturas: lista } = JSON.parse(texto);
    assinaturas.set(cliente, lista);
    response.statusCode = 204;
    response.end();
  });
});
await app.listen(process.env.API_PORT || process.env.PORT || 3001);
