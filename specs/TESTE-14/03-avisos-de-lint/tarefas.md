## Mapa
- Tocar: `apps/web/src/features/todos/agenda-criacao.test.tsx` (linhas ~13, ~79, ~96), `apps/web/src/features/todos/agenda-semana.test.tsx` (linha ~151); opcional `apps/web/src/test-utils.tsx`.
- Exemplo: o `api()` tipado de `componentes-ui.test.tsx` (`new URL(input, 'http://localhost')`, `init.body as string`).
- Testes atuais: os dois próprios arquivos (`agenda-criacao`, `agenda-semana`).
- Focados: `pnpm --filter @lista-tarefas/web test agenda-criacao agenda-semana`; `pnpm lint`.
- Atenção: não mexer em `.oxlintrc.json` nem usar `oxlint-disable`.

## 1. Corrigir a causa
- [x] 1.1 Rodar `pnpm lint` e anotar os 4 avisos (arquivo:linha) antes de mexer.
- [x] 1.2 Em `agenda-criacao.test.tsx`, tipar a leitura de `input`/`init.body` no mock de `fetch` (só `string` vira texto; outro tipo falha o teste com mensagem clara), sem mudar o que o teste confere.
- [x] 1.3 Em `agenda-semana.test.tsx`, trocar `String(url)` por conversão tipada do argumento do `fetch` (`string`, `URL`, `Request`).
- [x] 1.4 Teste do CA-2: rodar `agenda-criacao` e `agenda-semana` e ver todos os testes passarem, com os mesmos nomes e asserções. — não se aplica "falhou sem a mudança" (suíte antiga reaproveitada)
- [x] 1.5 Conferir (não é critério): `pnpm lint` termina com 0 avisos e 0 erros e `git diff` sem `.oxlintrc.json` nem `oxlint-disable` novo.
