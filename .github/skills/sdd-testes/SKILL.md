---
name: sdd-testes
description: Como testar no fluxo SDD sem navegador automatizado - o nível certo de cada critério (unitário, componente, integração), testes independentes, rede e relógio simulados, o que fica como conferência visual e a conferência com a base em refatoração de tela. Use ao planejar, escrever ou revisar testes.
---

# Testes no fluxo SDD

Este fluxo **não usa Playwright nem navegador automatizado**, e não depende de
Docker. A prova de cada critério é um teste que roda no próprio runner do
projeto (Vitest, Jest, JUnit, pytest…). O que só um navegador de verdade
provaria é conferido pelo desenvolvedor no localhost e vira critério `(visual)`.

## Cada critério no nível certo

| O que o critério diz | Nível | Como |
|---|---|---|
| Regra, cálculo, validação, formatação | **unitário** | função ou classe sozinha, sem rede nem banco |
| O que a tela mostra e faz: estados vazio, carregando e erro, formulário, clique, mensagem, o que habilita ou desabilita | **componente** | o componente montado com o framework de teste do projeto (Testing Library, TestBed, Vue Test Utils), a rede simulada na borda |
| Endpoint, permissão, filtro, ordem e limite juntos, transação, formato de resposta | **integração** | a API de verdade, em **porta de teste**, no **banco de teste**, chamada por HTTP (supertest, MockMvc, TestRestTemplate…) |
| Aparência pura (cor, tema, hover, animação, sobreposição, o que depende de layout) | **`(visual)`** | sem teste: o desenvolvedor confere no localhost |

Regras:

- Use o framework de teste que o projeto **já tem**. Se não houver nada para o
  nível pedido, é dependência nova: pergunta ao dono (`[dependencia]`).
- Teste de componente **simula só a borda** (rede, relógio, armazenamento), nunca
  o código que o teste deveria provar.
- Vazio, carregando e erro de uma tela se provam em teste de componente, com a
  resposta da rede simulada (vazia, pendente, 500).
- Não meça estilo computado nem animação em teste automatizado.
- Teste de componente não tem layout: o que depende dele (hover, área clicável,
  menu cortado por rolagem) fica `(visual)`, e a spec diz **onde** conferir
  (`localhost: Lista › menu do último cartão`).
- **Layout responsivo:** a ordem do HTML segue a ordem visual da largura
  principal; não reordene com CSS (`order`, `grid-area`, `*-reverse`) o que muda
  a ordem de leitura, porque o Tab e o leitor de tela seguem o HTML. Se o
  celular pedir outra ordem, avise com as opções.

## Testes independentes

- Cada teste monta o seu estado e roda em qualquer ordem, sozinho e em
  repetição (rode a suíte duas vezes seguidas para provar).
- Dados únicos por teste (sufixo aleatório ou contador); nunca depender do que
  outro teste criou, nem `.last()`/`.first()` para achar o item "do teste".
- **Relógio fixo** em teste que calcula "hoje", "amanhã" ou dia da semana
  (`vi.setSystemTime`, `jest.useFakeTimers().setSystemTime`, `Clock.fixed`).
- Integração: o banco de teste é do fluxo (`sdd_<card>`); migrações e seed
  rodam nele, nunca no do dono. Limpe o que o teste criou ou use uma transação
  que volta no fim.

## Ver o teste falhar

Antes de dar um teste por feito, **veja-o falhar sem a mudança**: escreva-o
antes do código e rode, ou desfaça por um instante a linha que o faz passar.
Teste com várias conferências: veja **cada uma** falhar. Só então marque a
tarefa com `— falhou sem a mudança`.

## Refatoração que mexe na tela: conferência com a base

Sem navegador automatizado, a aparência não é medida pelo fluxo. O
`tarefas.md` da spec termina com `## Conferência com a base`:

```
## Conferência com a base
- Base: <sha da base do card>
- Estados a comparar: <lista, no celular e no desktop>
- Como ver a base: git worktree add ../sdd-base <Base> → subir na porta de teste → git worktree remove ../sdd-base
- não medida: sem navegador automatizado; o desenvolvedor compara no localhost
```

O resumo final diz, em destaque, que **ninguém mediu a aparência**.

## Portas

Rode sempre com as portas, a pasta de build e o banco de **teste** do
`specs/sdd.json`. Antes de subir algo, confirme a porta livre (`lsof -nP
-iTCP:<porta> -sTCP:LISTEN`). Ocupada: o orquestrador escolhe outra livre que
não seja do `dev`; nunca se mata o processo do desenvolvedor.
