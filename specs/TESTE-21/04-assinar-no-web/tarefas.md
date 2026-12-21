## Mapa
- Tocar: `apps/web/src/domains/conta/` (`menu-da-conta.tsx`, `conta-api.ts`, `use-sessao.ts`, `conta.css`, `index.ts`, novos componentes), `app/assinatura/page.tsx`, `app/app-shell.tsx` (`SEM_MOLDURA`, aviso), `DESIGN.md` ("Menu da conta").
- Exemplo: `entrar-form.tsx`/`use-envio.ts` (trava de envio), `use-volta.ts` (query depois de hidratar), `cartao-da-conta.tsx`; navegar para fora com `lib/navegar.ts`.
- Testes atuais: `domains/conta/menu-da-conta.test.tsx`, `app/app-shell.test.tsx`, `apps/e2e/tests/jornada-conta.spec.ts` (`/^Grátis até/` continua). `src/proxy.ts` já exige sessão em `/assinatura`.
- `estrutura.test.ts`: `app/` só importa pelo `index.ts`; `domains/` usa `apiFetch`, nunca `fetch`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 WEB_PORT=3100 API_PORT=3101 pnpm test:e2e jornada-assinatura` (compilar numa cópia).

## Expectativas atuais que mudam
- `apps/web/src/domains/conta/menu-da-conta.test.tsx`, "CA-8: %s mostra o nome e, no menu, …", caso "depois do vencimento": "Período grátis encerrado em 30/12" vira "Período grátis encerrado". Motivo: o card tira a data e quem decide é a `situacao` do servidor.
- Preparo, sem mudar expectativa: o `eu` simulado desse arquivo ganha `situacao`, `assinaturaAte` e `isento`. Motivo: a resposta passa a ser validada com esses campos.
- `apps/e2e/tests/layout-menu-da-conta.spec.ts` e `jornada-conta.spec.ts` não mudam (a conta segue no grátis). O menu ganha um botão: o caso da janela de 300 px de altura precisa continuar passando.

## 1. Menu
- [x] 1.1 `conta-api` (valida com zod; checkout e portal) e textos por situação
- [x] 1.2 Botões com trava, erro e releitura no 409
- [x] 1.3 Teste do CA-1: texto de cada situação — falhou sem a mudança
- [x] 1.4 Teste do CA-2: isento — falhou sem a mudança
- [x] 1.5 Teste do CA-3: Assinar e quem não vê — falhou sem a mudança
- [x] 1.6 Teste do CA-4: portal — falhou sem a mudança
- [x] 1.7 Teste do CA-5: clique duplo, falha e 409 — falhou sem a mudança
- [x] 1.8 Aviso de pagamento pendente no conteúdo
- [x] 1.9 Teste do CA-6: aviso só em `pendente` — falhou sem a mudança

## 2. Volta da Stripe
- [x] 2.1 Página `/assinatura` sem moldura
- [x] 2.2 Teste do CA-7: confirmando e confirmado (relógio falso) — falhou sem a mudança
- [x] 2.3 Teste do CA-8: 30 s, com falhas no meio — falhou sem a mudança
- [x] 2.4 Teste do CA-9: cancelado — falhou sem a mudança

## 3. Jornada e regras
- [x] 3.1 Jornada e2e: `jornada-assinatura.spec.ts`, conta grátis vê o prazo, "Assinar" leva à URL do falso (`page.route` responde essa página), evento assinado pelo web, `/assinatura?retorno=ok` confirma, menu mostra "Assinatura ativa" e "Gerenciar assinatura" leva ao portal falso (CA-1, CA-3, CA-4, CA-7)
- [x] 3.2 `DESIGN.md`: menu com a situação, aviso de pendente e a página de volta, cada regra com o porquê

## 4. Revisão 1
- [x] 4.1 Teste do CA-5: com a conta `pendente` (menu aberto e aviso na tela, no `AppShell`), clicar em "Gerenciar assinatura" do aviso com o pedido pendente e conferir que o "Gerenciar assinatura" do menu fica desabilitado e que saiu um pedido só (e o inverso, clicando no menu): provar que os dois caminhos dividem a trava; ver falhar com o estado local em um dos dois — falhou sem a mudança
