## Mapa
- Tocar: `apps/web/src/app/{cadastro,entrar}/page.tsx` (novos), `app/app-shell.tsx`, `domains/conta/` (novo, com `index.ts` e `conta.css`), `lib/navegar.ts`, `DESIGN.md`, `package.json` (`test:qa`), `apps/e2e/tests/{jornada-conta,layout-conta}.spec.ts` e `conta.ts` (IP e conta únicos). Testes de componente: `app/conta-paginas.test.tsx`, `domains/conta/formularios.test.tsx`.
- Exemplo: `domains/todos/criar/` (formulário e envio duplo), `components/ui/{input,button,card}.tsx`, `components/logo-fluxo.tsx`; skill `web-next` e `apps/web/AGENTS.md`.
- Testes atuais: `app/app-shell.test.tsx`, `domains/estrutura.test.ts`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada-conta`.
- e2e: cada teste que cadastra manda um `x-forwarded-for` próprio (`extraHTTPHeaders`; o rewrite repassa), senão o limite da spec 01 barra a suíte.

## 1. Telas

- [x] 1.1 `domains/conta/`: campo com rótulo e erro, campo de senha com mostrar/ocultar, chamadas de cadastro e login
- [x] 1.2 Formulário e página de cadastro
- [x] 1.3 Formulário e página de entrar
- [x] 1.4 `AppShell` sem cabeçalho e barra em `/entrar` e `/cadastro`
- [x] 1.5 `DESIGN.md`: regras das telas de conta, cada uma com o porquê

## 2. Testes

- [x] 2.1 Teste do CA-1: conteúdo do cadastro e moldura ausente — falhou sem a mudança
- [x] 2.2 Teste do CA-3: cada mensagem, ligação com o campo, foco e nenhum pedido — falhou sem a mudança
- [x] 2.3 Teste do CA-4: 409 com o link — falhou sem a mudança
- [x] 2.4 Teste do CA-5: alternar nos dois formulários sem enviar — falhou sem a mudança
- [x] 2.5 Teste do CA-6: clique duplo e Enter com o pedido pendente — falhou sem a mudança
- [x] 2.6 Teste do CA-7: conteúdo, envio e navegação para `/tarefas` — falhou sem a mudança
- [x] 2.7 Teste do CA-8: 401 mantém o e-mail — falhou sem a mudança
- [x] 2.8 Teste do CA-9: 429 nos dois — falhou sem a mudança
- [x] 2.9 Teste do CA-10: rede caída e 500 nos dois — falhou sem a mudança
- [x] 2.10 Jornada e2e `jornada-conta.spec.ts`: criar a conta, cair em `/tarefas` e criar uma tarefa; incluir no `test:qa` (CA-2) — falhou sem a mudança
- [x] 2.11 Teste do CA-11: e2e a 375 px, cadastro completo sem rolagem lateral — falhou sem a mudança
