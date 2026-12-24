# Tarefas: TESTE-24 · 03-redefinir-senha

## Mapa

- Tocar: `apps/web/src/domains/conta/` (`redefinir-senha-form.tsx` e `use-parametro-unico.ts` novos; `conta-api.ts`, `use-envio.ts`, `entrar-form.tsx`, `index.ts`), `apps/web/src/app/redefinir-senha/page.tsx` (novo).
- Exemplo: `esqueci-senha-form.tsx` e `esqueci-senha-form.test.tsx` (spec 02), `campo.tsx` (`CampoSenha`).
- Testes atuais: `domains/conta/formularios.test.tsx`, `proxy.test.ts`, `app/conta-paginas.test.tsx`.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/domains/conta src/proxy.test.ts src/app`.

## 1. Tela

- [x] 1.1 `conta-api.ts`: `redefinirSenha` (POST `/api/auth/redefinir-senha`; 400 vira a mensagem do link; 429 a do limite; o resto "Não foi possível redefinir a senha. Tente novamente.").
- [x] 1.2 `use-parametro-unico.ts`: lê um parâmetro do endereço uma vez e o tira com `replaceState`, seguro no modo estrito.
- [x] 1.3 `use-envio.ts`: parâmetro `destino`.
- [x] 1.4 `redefinir-senha-form.tsx` e `app/redefinir-senha/page.tsx` (`referrer: 'no-referrer'`): duas senhas com "mostrar senha", botão "Salvar nova senha", estado de link inválido sem token, link "Pedir um novo link" quando a API recusa.
- [x] 1.5 `entrar-form.tsx`: aviso "Senha alterada. Entre com a nova senha." com `?senha=redefinida`, que sai do endereço.

## 2. Testes

- [x] 2.1 Teste do CA-1 em `domains/conta/redefinir-senha-form.test.tsx` › "CA-1: ..." (três) e `app/conta-paginas.test.tsx` › "CA-1: /redefinir-senha mostra ..." — falhou sem a mudança
- [x] 2.2 Teste do CA-2 › "CA-2: senhas %s são recusadas ..." — falhou sem a mudança
- [x] 2.3 Teste do CA-3 › "CA-3: a recusa 400 ..." — falhou sem a mudança
- [x] 2.4 Teste do CA-4 › "CA-4: falha %s ..." — falhou sem a mudança
- [x] 2.5 Teste do CA-5 › "CA-5: sem token ..." e `use-parametro-unico.test.tsx` › "CA-5: ..." — falhou sem a mudança
- [x] 2.6 Teste do CA-6 › "CA-6: o token sai do endereço ..." e `use-parametro-unico.test.tsx` › "CA-6: ..." (duas) — falhou sem a mudança
- [x] 2.7 Teste do CA-7 em `proxy.test.ts` › "CA-7: ..." — falhou sem a mudança
