# Zerar os avisos no-base-to-string dos testes

Card: TESTE-14
Base: 4e71cab9b5c185d5fe5af6f80b435515fce4b6a4
Tipo: refatoração

## Contexto

`pnpm lint` (oxlint type-aware) hoje dá 4 avisos `typescript(no-base-to-string)`, todos em testes do web, confirmados na base: `apps/web/src/features/todos/agenda-criacao.test.tsx` (3: `String(init.body)`, `init.body` e similares nas linhas ~13, ~79, ~96) e `agenda-semana.test.tsx` (1: `String(url)` em `mocked.mock.calls.map(([url]) => String(url))`, linha ~151). O tipo do argumento do `fetch` (`RequestInfo | URL`, `BodyInit`) pode ser um objeto que vira `[object Object]`.

## O que muda

- Os mocks de `fetch` desses dois arquivos passam a converter o argumento de forma tipada (por exemplo, uma função que trata `string`, `URL` e `Request`, e lê `init.body` só quando é `string`), em vez de `String(...)` sobre tipo amplo.
- Sem desligar a regra (`.oxlintrc.json` intocado, sem `oxlint-disable`) e sem enfraquecer os testes: as mesmas expectativas, o mesmo conteúdo conferido.

## Fora do escopo

- Outros testes e a configuração do lint; nenhum comportamento da aplicação.

## Critérios de aceite

- **CA-2** Dado `agenda-criacao.test.tsx` e `agenda-semana.test.tsx`, quando rodam, então todos os testes passam com as mesmas expectativas de antes (nenhum teste removido, pulado ou com asserção mais fraca), e `.oxlintrc.json` não muda. Prova: a suíte existente, nomes inalterados.

## Conferência (não é critério)

Verificação de comando, não comportamento; é do revisor, sem teste permanente:

- `pnpm lint` termina com 0 avisos e 0 erros em todos os pacotes (hoje: 4 avisos);
- `.oxlintrc.json` sem diff;
- nenhum `oxlint-disable` novo em `apps/` e `packages/`.

## Decisões do desenvolvedor

- Corrigir a causa, sem desligar a regra nem enfraquecer os testes (card).

## Decisões tomadas sem consulta

- Se o mesmo ajuste servir aos dois arquivos, um helper tipado em `apps/web/src/test-utils.tsx` é aceitável; senão, funções locais em cada arquivo (menos arquivos tocados).
- O CA-1 original (lint com 0 avisos) saiu da lista de critérios e virou "Conferência", por analogia à spec 02 (verificação final de comando não é critério); o desenvolvedor pode reverter.
- Sem teste novo: a "prova" é a suíte existente verde e o lint limpo; teste que confira o número de avisos seria fato do card preso em teste.
