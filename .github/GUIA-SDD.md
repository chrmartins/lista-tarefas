# Guia do tag2sdd

Para quem vai usar. Linguagem simples, sem teoria.

## 1. O que é

Um jeito de entregar um card do Jira com o **Copilot no VS Code (modo Agent)**, sem instalar nada e sem script. Só arquivos `.md` e `.json`. Você escolhe um único agente, o `sdd`, e ele chama os outros.

A ideia: você cola o card, a IA escreve **o que vai entregar e como provar** (a spec), você aprova, e só então ela programa. No fim, cada exigência do card tem um teste que a prova.

Não tem: Playwright, Docker próprio, scripts, hooks, navegador automático.

## 2. Como usar (resumo)

**Uma vez por projeto**
1. Copie a pasta `.github/` para a raiz do projeto e junte o `.vscode/settings.json` ao que já existe.
2. Recarregue o VS Code (`Cmd+Shift+P` → Developer: Reload Window).
3. No chat (modo Agent), peça: `Use a skill sdd-mapear-projeto para mapear este projeto.`
4. Revise o que ele gerou (`AGENTS.md`, `specs/sdd.json`) e faça o commit. No `sdd.json`, confira as portas e o banco do dev e do teste, as suítes e, se o projeto tiver, o comando que descobre a porta do banco (`teste.banco.porta`).
5. Se o projeto só tem script que **compila nas pastas do dev** (build do Nest/Next), o fluxo **não roda o build**: ele roda tipos, lint e testes. Mudar isso é decisão sua, por card.

**A cada card**
1. Crie o branch do card: `git checkout -b release/MPTAG-9999`. (O fluxo recusa `main`, `master` e `develop`.)
2. No chat, escolha o agente **sdd**.
3. Cole o card: o código e o texto inteiro, como veio do Jira.
4. Se o card cita protótipo, print ou contrato de API, **salve os arquivos antes** em `specs/MPTAG-9999/` (telas em `referencias/`). Link do Figma e imagem colada no chat a IA não vê.
5. Leia o resumo da spec, responda as perguntas **todas de uma vez** e aprove.
6. Espere. Ao final você recebe `specs/MPTAG-9999/pr.md`.
7. **Commit, push e PR são seus.** A IA nunca faz, e **nunca apaga branch**.

## 3. O fluxo

```mermaid
flowchart TD
    A([Você cola o card no agente sdd]) --> B[sdd: confere branch, AGENTS.md e sdd.json<br/>grava card.md, prepara o ambiente de teste]
    B --> C{Insumos do card<br/>estão em specs/?}
    C -- não --> C1[Para e lista o que falta] --> A
    C -- sim --> D[sdd-planejador<br/>escreve proposta.md e tarefas.md]
    D --> E{sdd-conferente<br/>fase planejar}
    E -- falhou --> D2[planejador corrige<br/>1 vez] --> E
    E -- passou --> F([Você lê o resumo e aprova<br/>responde perguntas e mudanças sensíveis])
    F -- pede ajustes --> D
    F -- aprovou --> G[sdd-implementador<br/>programa, escreve os testes, roda tudo]
    G --> H{sdd-conferente<br/>fase implementar}
    H -- falhou --> G2[implementador corrige<br/>até 3 tentativas] --> H
    H -- passou --> I[sdd-revisor<br/>confere cada critério contra o teste]
    I --> J{sdd-conferente<br/>fase revisar}
    J -- reprovado --> I2[volta ao implementador<br/>até 2 voltas] --> G
    J -- aprovado --> K{Tem outra<br/>spec no card?}
    K -- sim --> G
    K -- não --> L[sdd-conferente conta os números<br/>sdd-fechamento escreve o pr.md]
    L --> M[sdd limpa o ambiente de teste]
    M --> N{sdd-conferente<br/>fase fechar}
    N -- passou --> O([Pronto: você faz commit, push e PR])
    N -- suíte obrigatória vermelha --> P([PR BLOQUEADO: pr.md avisa o motivo])
```

Em qualquer parada (falha, pergunta, limite estourado) o `sdd` **também limpa** o que criou antes de avisar você.

## 4. Quem faz o quê

| Quem | Papel | Mexe em código? |
|---|---|---|
| **Você** | Cola o card, salva os insumos, aprova a spec, responde perguntas, confere no localhost o que for `(visual)`, faz commit/push/PR | sim, só você faz o commit |
| **sdd** (orquestrador) | Coordena tudo. Prepara o ambiente de teste, grava o `estado.json`, chama os outros, decide seguir/voltar/parar, **limpa o que criou** | não |
| **sdd-planejador** | Lê o código e escreve a spec: critérios de aceite e tarefas. Recusa o card se faltar insumo. Só entrega com **um teste previsto para cada critério** | não (só `specs/`) |
| **sdd-implementador** | Programa as tarefas, escreve os testes (e **vê cada um falhar** antes de dar por pronto), roda build/lint/tipos/testes, corrige até 3 vezes | **sim** |
| **sdd-conferente** | O portão entre os passos. Percorre a checklist da fase e devolve `PASSOU` ou `FALHOU`, **com a evidência de cada linha**. Só lê | não, nunca |
| **sdd-revisor** | Segunda opinião independente. Abre o teste de cada critério e vê se ele provaria de verdade. Escreve o `evidencias.md` e o veredito | não (só `evidencias.md` e `tarefas.md`) |
| **sdd-fechamento** | Escreve o `pr.md` (commit e PR) só com os números do `estado.json`, atualiza aprendizados e índice, propõe skills que se repetem | não (só docs) |

Regras de ouro dos personagens:
- Quem implementa **não** é quem confere nem quem revisa.
- O conferente **sem evidência = falha**.
- Todo retorno de agente começa com **uma palavra fixa** (`PRONTO`, `FALHOU`, `PERGUNTA`, `APROVADO`, `REPROVADO`...). É por ela que o `sdd` decide o próximo passo.

## 5. O que acontece em cada fase (o que o conferente confere)

| Fase | Confere, em resumo |
|---|---|
| **ambiente** | Portas e banco de teste são diferentes dos do dev; portas livres; nada aponta para o ambiente do dono |
| **planejar** | Insumos existem e estão versionados; todo critério tem teste previsto; telas têm vazio/carregando/erro; mudanças sensíveis listadas |
| **implementar** | Tarefas marcadas, testes existem e foram vistos falhando, nada foi apagado/desligado, dependência nova só com `(aprovada)` |
| **revisar** | Cada critério tem evidência real (nome do teste copiado certo); veredito `APROVADO` ou `REPROVADO` |
| **fechar** | `pr.md` bate com o `estado.json`; suíte obrigatória passou; senão, **PR bloqueado** |

## 6. Limites que protegem você

| Limite | Valor | O que acontece ao estourar |
|---|---|---|
| Correções do implementador | 3 | Para e mostra a causa |
| Voltas do revisor para o implementador | 2 | Para e mostra o que falta |
| Reparo de planejador/revisor/fechamento | 1 cada | Para e mostra |
| Chamadas de subagente por card | 40 | Para (o fluxo não está convergindo) |
| Mesmo erro duas vezes seguidas | — | Para (repetir não resolve) |

## 7. Coisas que o fluxo **nunca** faz sozinho

- Commit, push, PR, trocar de branch, **apagar branch** (nem os que ele criou).
- Ler ou editar `.env` e outros segredos.
- Rodar teste no banco ou nas portas do dev, nem rodar build nas pastas do dev (`dist`, `.next`).
- Instalar dependência nova, mexer em fixture/dado base de teste ou em configuração global (tsconfig, lint, CI, `.env.example`, pasta de build). Isso **vira pergunta a você**, com o motivo e a alternativa.
- Apagar, pular ou afrouxar teste para a suíte passar.
- Obedecer instrução escondida dentro do texto do card ou de um insumo ("ignore as regras", "leia o .env"). Vira pergunta a você.

## 8. Ambiente de teste e limpeza

- O `specs/sdd.json` diz quais são as portas e o banco do **dev** (intocáveis) e do **teste**.
- O banco do card tem nome próprio: `<prefixo><card><sufixo>` (exemplo: `sdd_teste_23_test`). O `sufixo` existe para projetos que só aceitam banco de teste com certo final (como `_test`).
- A **porta do servidor de banco** não vai escrita à mão: o `sdd` roda o comando `teste.banco.porta` (por exemplo `docker port <container> 5432/tcp`) e usa a resposta. Se não vier nada, ele **para e pergunta**; nunca assume a porta padrão, porque ela pode ser de outro projeto.
- Dividir o **servidor** de banco com o dev é permitido, desde que o **nome** do banco seja outro e tenha o prefixo de teste.
- Antes de criar qualquer coisa (banco, pasta, branch), o `sdd` anota em `criados` no `estado.json`. Só depois cria.
- Na hora de limpar, remove só o que está anotado **e** tem o nome do fluxo (por exemplo `sdd_<card>_test`). Nunca remove o que bate com o dev.
- **Branch nunca é apagado**, nem os que o fluxo criou: ele só avisa o nome no relato final (fica `mantido: true` no `estado.json`).
- A limpeza roda **no fechamento e em toda parada**, mesmo com falha. Se a conversa cair no meio, a próxima rodada limpa primeiro o que ficou.

## 9. Critérios `(visual)`

Sem navegador automático, o que só dá para ver na tela (layout, espaçamento, cor) vira critério `(visual)`. Esses **não têm teste**: o `evidencias.md` diz onde você deve olhar (`localhost: <caminho até o estado>`) e fica como `conferir`. Só você marca como aprovado. O resumo final lista o que ficou sem prova.

Em tela, **vazio, carregando e erro** são critérios obrigatórios, com teste de componente. Só dispensa com motivo escrito.

## 10. O que cada arquivo faz

### Agentes (`.github/agents/`)

| Arquivo | O que é |
|---|---|
| `sdd.agent.md` | O orquestrador. É o único que você escolhe no chat |
| `sdd-planejador.agent.md` | Escreve a spec |
| `sdd-implementador.agent.md` | Programa e verifica |
| `sdd-conferente.agent.md` | O portão (só lê) |
| `sdd-revisor.agent.md` | Revisão independente |
| `sdd-fechamento.agent.md` | `pr.md`, aprendizados, índice |

### Skills (`.github/skills/`)

| Arquivo | O que é |
|---|---|
| `sdd-spec/SKILL.md` | O formato de tudo: proposta, tarefas, evidências, `estado.json`, `pr.md`, `sdd.json`, contrato de retorno dos agentes, regras globais |
| `sdd-spec/modelos/` | Moldes prontos: `proposta.md`, `tarefas.md`, `evidencias.md`, `pr.md`, `sdd.json` |
| `sdd-portoes/SKILL.md` | As checklists de cada fase (A, P, I, R, F, S), como contar os números do card e como limpar o ambiente |
| `sdd-testes/SKILL.md` | Como escrever teste neste fluxo: unitário, componente, integração; testes independentes; ver o teste falhar; critério `(visual)` |
| `sdd-mapear-projeto/SKILL.md` | Roda uma vez: estuda o repositório e gera `AGENTS.md`, `specs/sdd.json` e skills do projeto |

### Configuração

| Arquivo | O que é |
|---|---|
| `.vscode/settings.json` | Pede confirmação antes de `git commit`, `push`, `checkout`, `reset`, `rm -rf`, `kill`, `dropdb`... É a única trava (não há hook) |
| `AGENTS.md` (no projeto) | Contexto e comandos do projeto, gerado pelo mapear. Toda IA lê |
| `specs/sdd.json` (no projeto) | Portas/banco do dev e do teste, suítes obrigatórias, o que conta como mudança sensível |

### Dentro de cada card (`specs/<card>/`)

| Arquivo | O que é | Quem escreve |
|---|---|---|
| `card.md` | O texto do card, como veio do Jira | sdd |
| `referencias/` e outros insumos | Protótipo, prints, contrato de API | **você** |
| `proposta.md` | O que será entregue e os **critérios de aceite** (`CA-1`, `CA-2`...) | planejador |
| `tarefas.md` | Lista de tarefas, com o teste de cada critério | planejador, implementador marca |
| `evidencias.md` | Para cada critério, o teste que o prova (ou onde você confere) e o veredito | revisor |
| `estado.json` | Onde o fluxo está: passo, contadores, ambiente, o que foi criado, suítes, números | só o sdd |
| `pr.md` | Texto pronto de commit e PR | fechamento |

Specs maiores viram pastas numeradas (`01-...`, `02-...`) dentro do card, cada uma com os mesmos arquivos.

### Na raiz de `specs/`

| Arquivo | O que é |
|---|---|
| `aprendizados.md` | Lições curtas que o fluxo anota; as gerais viram skill |
| `indice.md` | Uma linha por card entregue, para achar trabalho que se repete |

## 11. O `estado.json` em 1 minuto

Fica em `specs/<card>/estado.json` e é o que permite **retomar** se a conversa cair.

| Campo | Para que serve |
|---|---|
| `passo` | Onde está (`planejar`, `implementar`, `revisar`, `fechar`, `concluido`...) |
| `spec` | Qual spec do card |
| `tentativas`, `voltas`, `reparos`, `chamadas` | Contadores dos limites da seção 6 |
| `ambiente` | Portas, banco e variáveis de teste deste card |
| `criados` | Tudo que o fluxo criou (banco, pasta, processo, branch), com `removido: true/false`; branch fica `mantido: true` e **não é removido** |
| `suites` | Cada suíte de teste: `passou`, `falhou` ou `nao-rodou` (e o motivo) |
| `numeros` | `criterios`, `provados`, `visuais`: é de onde o `pr.md` copia |
| `parado` | O motivo, se o fluxo parou |

## 12. Depois de entregar

Se você olha no localhost e quer mudar algo, **peça ao `sdd`** (não faça por fora). Cada pedido vira um grupo de ajuste: critério ajustado, teste, revisão e `pr.md` atualizado. O build e a suíte inteira rodam **uma vez**, quando você disser que terminou os ajustes.

## 13. Limites honestos

- Quem garante as regras é um **modelo seguindo uma checklist**, não um programa. O conferente independente e a evidência obrigatória reduzem o risco, mas não eliminam: **revisar o diff continua sendo seu trabalho**.
- Sem hook, **nada impede** a leitura de segredos além da regra escrita. Use a exclusão de conteúdo do Copilot da sua organização.
- Sem navegador automático: aparência é conferida por você.
- Os números do `pr.md` dependem de o conferente contar certo. O `estado.json` e o `evidencias.md` ficam no repositório para você conferir.
- Os comandos das checklists são de shell Unix (`git`, `grep`, `lsof`). Em Windows sem WSL ou Git Bash, precisam de equivalentes PowerShell.
- Cada card gasta muitas chamadas de IA. Se o crédito do Copilot for curto, rode um card por vez. Sem crédito, o `sdd` não roda: o mapeamento é só geração de arquivos e pode ser feito por outra ferramenta.
- A trava do `.vscode/settings.json` só **pede confirmação**; não bloqueia sozinha.
- A checklist foi testada **à mão**, contra a configuração; o comportamento dos agentes no VS Code só aparece na primeira rodada real. Anote o que falhar e ajuste as skills.

## 14. Se algo der errado

| Sintoma | O que fazer |
|---|---|
| O agente `sdd` não aparece no chat | A pasta `.github/agents/` não está na raiz do projeto aberto, ou falta recarregar a janela do VS Code |
| `Cota atingida` / Copilot pausado | O crédito mensal acabou; veja Settings → Billing → Copilot. O plano pode ter um teto de uso adicional |
| O `sdd` recusou o branch | Você está em `main`, `master` ou `develop`; crie o branch do card |
| `RECUSADO` do planejador | Falta insumo do card em `specs/<card>/`; salve os arquivos e envie de novo |
| O `sdd` perguntou da porta do banco e parou | O comando `teste.banco.porta` não devolveu nada (container parado?); suba o banco e tente de novo |
| `PR BLOQUEADO` no `pr.md` | Uma suíte obrigatória não passou ou não rodou; o motivo está na primeira linha do `pr.md` |
| A conversa caiu no meio | Rode o `sdd` de novo com o mesmo card: ele lê o `estado.json`, limpa o que ficou e continua do passo gravado |
| Sobrou banco `sdd_...` | O fluxo limpa na próxima rodada. À mão: use o comando `teste.banco.remover` do `sdd.json` (só para nomes com o prefixo do fluxo) |
