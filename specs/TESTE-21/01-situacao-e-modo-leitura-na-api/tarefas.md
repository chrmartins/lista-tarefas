## Mapa
- Tocar: `apps/api/prisma/schema.prisma` e migração nova (skill `migracao-prisma`); `src/auth/{auth.service,auth.module,auth.controller}.ts`; novos `src/assinatura/{situacao,modo-leitura.guard,livre-no-modo-leitura}.ts`; `packages/contracts/src/conta.ts` e `index.ts`.
- Exemplo: guard global em `src/auth/sessao.guard.ts` + `publica.ts`; o segundo `APP_GUARD` entra no `AuthModule` DEPOIS do `SessaoGuard` (precisa de `request.sessao`).
- Testes atuais: `test/auth.e2e-spec.ts` (linhas 87-93 e 212 mudam), `test/tarefas-por-conta.e2e-spec.ts` (lista as rotas registradas: copiar a técnica no CA-6), `test/migracoes.e2e-spec.ts`, `test/support/auth.ts` (preparo).
- Banco do dono: não aplicar migração. O `pnpm dev` dele (3001) recompila a cada arquivo salvo: editar schema e rodar `prisma generate`/build numa cópia no scratchpad e levar ao repositório no fim (aprendizados TESTE-20).
- Focados: `POSTGRES_PORT=5433 pnpm --filter @lista-tarefas/api test`; `pnpm --filter @lista-tarefas/contracts test`.

## Expectativas atuais que mudam
- `apps/api/test/auth.e2e-spec.ts`, "CA-1: cadastro grava nome e e-mail normalizados…": o `toEqual` do corpo ganha `situacao: 'gratis'`, `assinaturaAte: null` e `isento: false`. Motivo: CA-5.
- `apps/api/test/auth.e2e-spec.ts`, "CA-5: entra com o e-mail em qualquer caixa…": a lista de chaves do `eu` ganha `assinaturaAte`, `isento` e `situacao`. Motivo: CA-5.
- Preparo, sem mudar expectativa: `test/support/auth.ts` (`gratisAte` = agora vira 30 dias à frente). Motivo: a conta comum precisa estar no grátis para os testes atuais continuarem escrevendo.
- Conta vencida, isenta ou com assinatura só em conta própria do teste (criada no teste), nunca na de `preparo@exemplo.com`, que é reusada entre arquivos.

## 1. Banco e contratos
- [x] 1.1 Schema e migração: campos de `User` e tabela `StripeEvent`
- [x] 1.2 Teste do CA-9: migração preserva contas e dados, em `test/migracoes.e2e-spec.ts` — falhou sem a mudança
- [x] 1.3 Contratos: `Situacao`, `contaSchema` (zod) e `Conta` com os campos novos; mensagem `PAYMENT_REQUIRED_MESSAGE`

## 2. Situação
- [x] 2.1 Função pura `situacaoDe(conta, agora)` e `podeEscrever`
- [x] 2.2 Teste do CA-1: cada linha da tabela (unitário) — falhou sem a mudança
- [x] 2.3 Teste do CA-2: bordas de `gratisAte` e `assinaturaAte` (unitário) — falhou sem a mudança
- [x] 2.4 Teste do CA-3: status fora da tabela e encerrada com grátis no futuro (unitário) — falhou sem a mudança
- [x] 2.5 `toConta` devolve os campos novos; ajustar as expectativas de `auth.e2e-spec.ts`
- [x] 2.6 Teste do CA-5: cadastro, entrar e eu (HTTP) — falhou sem a mudança

## 3. Modo leitura
- [x] 3.1 `test/support/auth.ts` nasce no grátis (`create` e `update`); ajudantes que deixam vencida, isenta ou com status só a conta própria do teste
- [x] 3.2 Guard global 402 e decorador de rota livre
- [x] 3.3 Teste do CA-6: enumera as rotas registradas; toda escrita fora de auth dá 402 e o banco fica igual — falhou sem a mudança
- [x] 3.4 Teste do CA-7: leituras, busca, eu e sair em `leitura` — falhou sem a mudança
- [x] 3.5 Teste do CA-4: conta isenta escreve e devolve `ativa`/`isento` — falhou sem a mudança
- [x] 3.6 Teste do CA-8: cada situação com acesso escreve; `cancelando` vencida recebe 402 — falhou sem a mudança
