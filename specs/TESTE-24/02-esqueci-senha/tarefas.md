# Tarefas: TESTE-24 · 02-esqueci-senha

## Mapa

- Tocar: `apps/web/src/domains/conta/` (`conta-api.ts`, `use-envio.ts`, `entrar-form.tsx`, `esqueci-senha-form.tsx` novo, `conta.css`, `index.ts`), `apps/web/src/app/esqueci-senha/page.tsx` (novo), `apps/web/src/app/app-shell.tsx` (`SEM_MOLDURA`), `apps/web/src/lib/retorno.ts` (`TELAS_DE_CONTA`).
- Exemplo: `entrar-form.tsx` e `formularios.test.tsx` (formulário, envio e testes); `app/conta-paginas.test.tsx` (tela sem moldura).
- Testes atuais: `domains/conta/formularios.test.tsx`, `proxy.test.ts`, `lib/retorno.test.ts`, `app/conta-paginas.test.tsx`.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/domains/conta src/proxy.test.ts src/lib/retorno.test.ts src/app`.

## 1. Tela

- [x] 1.1 `conta-api.ts`: `pedirRedefinicao` (POST `/api/auth/esqueci-senha`; 429 com a mensagem do limite; o resto vira "Não foi possível enviar o link. Tente novamente.").
- [x] 1.2 `use-envio.ts`: parâmetro `aoConcluir`, que fica na página (solta a trava) em vez de navegar.
- [x] 1.3 `esqueci-senha-form.tsx` e `app/esqueci-senha/page.tsx`: campo E-mail, botão "Enviar link", confirmação fixa (`role="status"`), link "Voltar para entrar".
- [x] 1.4 `entrar-form.tsx`: link "Esqueci minha senha" (alinhado à direita, abaixo do campo de senha) e o estilo `.conta-esqueci` e `.conta-aviso` em `conta.css`.
- [x] 1.5 `retorno.ts` e `app-shell.tsx`: `/esqueci-senha` e `/redefinir-senha` são telas de conta (sem moldura, logado vai para `/tarefas`, nunca destino de volta).

## 2. Testes

- [x] 2.1 Teste do CA-1 em `domains/conta/esqueci-senha-form.test.tsx` › "CA-1: /entrar tem o link ..." — falhou sem a mudança
- [x] 2.2 Teste do CA-2 em `esqueci-senha-form.test.tsx` › "CA-2: um e-mail válido ..." e "CA-2: o botão fica desabilitado ..." e em `app/conta-paginas.test.tsx` › "CA-2: /esqueci-senha mostra ..." — falhou sem a mudança
- [x] 2.3 Teste do CA-3 em `esqueci-senha-form.test.tsx` › "CA-3: o e-mail ..." — falhou sem a mudança
- [x] 2.4 Teste do CA-4 em `esqueci-senha-form.test.tsx` › "CA-4: o limite (429) ..." — falhou sem a mudança
- [x] 2.5 Teste do CA-5 em `esqueci-senha-form.test.tsx` › "CA-5: falha de ..." — falhou sem a mudança
- [x] 2.6 Teste do CA-6 em `proxy.test.ts` › "CA-6: com cookie, /esqueci-senha e /redefinir-senha vão para /tarefas" — falhou sem a mudança
