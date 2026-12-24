---
name: sdd-portoes
description: Os portões do fluxo SDD sem scripts - checklists numeradas por fase (ambiente, planejar, implementar, revisar, fechar), como contar os números do card e como limpar o que o fluxo criou. Use ao conferir uma fase, ao decidir se o fluxo segue, volta ou para, e ao encerrar ou parar um card.
---

# Portões e limpeza (sem scripts)

Entre os passos, uma conferência decide se o fluxo **segue, volta ou para**.
Aqui não há programa: cada portão é uma **checklist** que o agente
`sdd-conferente` (contexto novo, só leitura) executa com comandos que já vêm
na máquina (`git`, `grep`, `test`, `ls`, `lsof`).

## Como se executa um portão

1. Percorra **todas** as linhas da fase, sem pular nenhuma, na ordem.
2. Cada linha termina com `✓` ou `✗` **e a evidência**: a saída do comando
   (curta) ou `arquivo:linha`. **Sem evidência, a linha é `✗`**: "parece que
   sim" não conta.
3. Na dúvida entre `✓` e `✗`, é `✗` e diz por quê. Nunca "corrija" o que
   conferiu: só relate (quem corrige é o passo, não o portão).
4. Termine com `PASSOU` (nenhum `✗`) ou `FALHOU: <n> problema(s)` e a lista
   dos `✗`, uma linha cada, com o que fazer.
5. Quem decide seguir, voltar ou parar é o orquestrador, pelo resultado e
   pelos contadores do `estado.json`, não por uma leitura solta do texto dos
   agentes.

Comandos abaixo são de shell tipo Unix (macOS, Linux, Git Bash, WSL). No
PowerShell, use o equivalente (`Select-String`, `Test-Path`, `Get-NetTCPConnection`).

Convenções: `<card>` é a pasta `specs/<card>/`; `<spec>` é a pasta da spec
(a do card, ou `specs/<card>/NN-nome/` em card dividido); `<Base>` é o `Base:`
da proposta; `<D>` e `<T>` são `dev` e `teste` do `specs/sdd.json`.

## Em toda fase (linhas S)

- S1 Se `<card>/estado.json` existe: é JSON válido (leia-o inteiro) e `passo`
  é um de `planejar`, `aprovar-spec`, `implementar`, `conferir`, `revisar`,
  `fechar`, `concluido`, `ajuste`.
- S2 `estado.chamadas` é no máximo 40 (se passou, `✗`: o fluxo não converge).
- S3 `tentativas` no máximo 3, `voltas` no máximo 2, cada `reparos.*` no máximo 1.

## Fase `ambiente` (antes de rodar qualquer coisa)

- A1 `specs/sdd.json` existe e é JSON válido (`test -f`; leia o arquivo).
- A2 Nenhuma porta de `teste.portas` aparece em `dev.portas`.
- A3 `teste.pastaBuild` não é a pasta de build do `dev` nem fica dentro dela.
- A4 Se há `teste.banco`: tem `prefixo`, `criar` e `remover`, e o nome do banco
  do `dev` **não** começa pelo prefixo.
- A5 `teste.env` não está vazio e nenhum valor dele usa porta de aplicação nem
  nome de banco do `dev`. Dividir o **servidor** de banco com o dev (mesma
  porta do Postgres) é permitido quando o **nome** do banco é outro e tem o
  prefixo de teste.
- A6 Com `estado.json`: `ambiente.portas`, `ambiente.pastaBuild`,
  `ambiente.banco` e `ambiente.env` também não coincidem com o `dev`; o banco
  tem o prefixo de teste.
- A7 Cada porta de `ambiente.portas` está livre: `lsof -nP -iTCP:<porta>
  -sTCP:LISTEN` sem saída.

## Fase `planejar` (antes de pedir a aprovação da spec)

Para cada spec do card:

- P1 `<spec>/proposta.md` tem `Card:`, `Base:` e `## Critérios de aceite` com
  linhas `- **CA-N** …`; os `CA-N` não se repetem.
- P2 `<Base>` é um commit que existe: `git rev-parse --verify <Base>^{commit}`.
- P3 O branch atual cita o card: `git branch --show-current`.
- P4 `<spec>/tarefas.md` existe, tem `## Mapa` e entre 4 e 30 tarefas.
- P5 **Prova por critério:** cada `CA-N` **não visual** é citado por uma tarefa
  `Teste do CA-N` que diz arquivo e nome do teste previsto. Liste cada `CA-N`
  com a tarefa que o cobre; critério sem tarefa é `✗`.
- P6 **Estados de tela** (só se a proposta tem `Aprovação visual:` e não é
  refatoração): existe critério **não visual** de cada um destes: vazio,
  carregando, erro. Falta algum e não há `Estados dispensados: <estado>
  (<motivo>)` para ele: `✗`.
- P7 **Mudanças sensíveis:** cada linha da seção tem `[dependencia]`,
  `[fixture]` ou `[config-global]` e `motivo:`; ou a seção diz `nenhuma`.
  Seção ausente: `✗`.
- P8 **Insumos** (veja abaixo, "Insumos").
- P9 `specs/sdd.json` passa na fase `ambiente`.

### Insumos (P8, repete-se em implementar, revisar e fechar)

1. `<card>/card.md` existe. Senão: `✗`.
2. Extraia do `card.md` todo caminho de arquivo (`grep -oE
   '[A-Za-z0-9_./-]+/[A-Za-z0-9_.-]+\.(png|jpe?g|gif|svg|webp|fig|pdf|html?|ya?ml|json|md|zip|csv|txt)'
   specs/<card>/card.md`, ignorando o que está em URL `http…`).
3. Para cada caminho citado: se for arquivo **versionado do projeto** (`git
   ls-files --error-unmatch <caminho>` dá certo) e não estiver em
   `specs/<card>/`, é código, ignore. Senão, o arquivo precisa existir **dentro
   de `specs/<card>/`** e aparecer em `## Insumos`. Citado e ausente: `✗`
   ("o card cita X e ele não está em specs/<card>/"). Existe mas não está na
   seção: `✗`.
4. Cada insumo da seção existe, está dentro de `specs/<card>/` e **não está
   ignorado**: `git check-ignore -q <caminho>` deve **falhar** (código 1).
   Ignorado: `✗`. (Versionar, isto é, commitar, é do desenvolvedor.)
5. Se o `card.md` cita "protótipo", "figma", "print", "screenshot", "mockup",
   "wireframe", "contrato", "openapi" ou "swagger" e `## Insumos` está vazio:
   `✗`. Se diz `nenhum — <motivo>`, `✓` com o aviso "o dono precisa confirmar o
   motivo" (vai para o resumo).

## Fase `implementar` (depois do implementador)

Tudo de P1 a P3 e P8, e mais:

- I1 Nenhuma tarefa pendente: `grep -c '^\s*- \[ \]' <spec>/tarefas.md` dá 0.
- I2 Toda tarefa `[x] … Teste do CA-N` termina com `falhou sem a mudança`.
- I3 Cada `CA-N` não visual é citado por uma tarefa de teste (como em P5).
- I4 Refatoração com tela: o `tarefas.md` tem `## Conferência com a base` com
  `Base:` igual à base do card, a lista de estados e a linha `não medida:`
  (aviso: o resumo final diz que ninguém mediu a aparência).
- I5 **Mudanças sensíveis no diff** (veja abaixo). Cada achado exige linha
  `(aprovada)` da mesma categoria em `## Mudanças sensíveis`.
- I6 **Ambiente do dono intocado:** nenhum arquivo do diff fixa porta, pasta de
  build ou banco do `dev` (`git diff <Base> | grep -nE '<portas e nome do banco
  do dev>'`, olhando só as linhas `+`).
- I7 `estado.json` tem `suites` para **toda** suíte do `sdd.json` e, nas
  obrigatórias da spec, o `status` registrado.

### Mudanças sensíveis no diff (I5)

Liste o que mudou: `git diff --name-status --no-renames <Base>` e `git
ls-files --others --exclude-standard` (arquivos novos). Ignore `specs/`.
Compare com `sdd.json › sensiveis` (ou os padrões do modelo):

- **dependencia:** qualquer mudança em manifesto ou lockfile. Em `package.json`,
  só conta se mudou um bloco `dependencies`, `devDependencies`,
  `peerDependencies` ou `optionalDependencies` (`git diff <Base> --
  package.json`); mudar `scripts` não é dependência.
- **fixture:** arquivo de fixture/seed/dado base **alterado ou apagado** (novo
  não conta).
- **config-global:** arquivo de configuração global alterado, apagado ou criado.

Achado sem linha aprovada da categoria: `✗ <categoria> (<arquivo>)`.

## Fase `revisar` (depois do revisor)

Tudo de `implementar` e mais, **para cada spec**:

- R1 `evidencias.md` existe e tem uma linha para cada `CA-N` da proposta.
- R2 Toda situação é `provado`, `conferir`, `aprovado` ou `sem prova`; nenhuma
  é `sem prova` (cada `sem prova` é `✗`).
- R3 Cada linha `provado` não visual tem a célula no formato `arquivo ›
  "nome"` (ou `arquivo › "nome" › "passo"`), **o arquivo existe** (`test -f`) e
  **contém o nome exatamente** (`grep -F -- '<nome>' <arquivo>`). Uma linha
  por teste; célula com vários testes ou notas: `✗`.
- R4 Todo `CA-N` não visual tem ao menos um `provado`.
- R5 A última linha `Veredito:` é `APROVADO` (`REPROVADO` é `✗` por definição).

## Fase `fechar` (card inteiro, depois do fechamento)

Tudo de `revisar` em todas as specs e mais:

- F1 **Limpeza:** em `estado.criados` todo item tem `removido: true`.
- F2 **Números:** `estado.numeros` é igual à contagem do card (abaixo).
- F3 **Suítes obrigatórias:** toda suíte do `sdd.json` cujo `quando` vale para
  este card (`sempre`; `com-tela` se alguma proposta tem `Aprovação visual:`)
  e toda com `obrigatoria: true` no estado está com `status: passou`, **ou**
  `jaFalhavaNaBase: true` com `aceitaPeloDono: true` (e a linha em `Decisões do
  desenvolvedor`). Senão `✗` "PR bloqueado: <suíte> (<status e motivo>)".
- F4 `pr.md` existe; se há suíte obrigatória sem passar, a primeira linha é
  `PR BLOQUEADO: …`; se não há, o texto não diz isso.
- F5 `pr.md` tem `Provas: <P> de <C> critérios provados, <V> visuais para
  conferir (<T> no total).` com **os mesmos números** do `estado.numeros`
  (`T = C + V`).
- F6 `pr.md` tem `- Rodaram:` e `- Não rodaram:`; cada suíte do estado com
  `status: passou` está em `Rodaram`, e cada uma das outras, em `Não rodaram`.
- F7 `pr.md` tem `Depois do merge` com `- Migração:`, `- Variáveis de
  ambiente:` e `- Deploy:`, cada uma com texto (ou "nenhuma").

## Contagem dos números do card (F2)

Para **cada spec** do card, a partir de `proposta.md` e `evidencias.md`:

- `criterios` = quantidade de `CA-N` **não visuais**;
- `provados` = quantos deles têm linha `provado` no `evidencias.md`;
- `visuais` = quantidade de `CA-N` terminados em `(visual)`.

Some as specs. O conferente devolve a tabela por spec e o total em JSON
(`{"criterios": 47, "provados": 47, "visuais": 4}`) para o orquestrador
gravar em `estado.numeros`. O `pr.md` nunca soma de cabeça.

## Limpeza (a cada parada e no fechamento)

Quem executa é o **orquestrador**, e é a última coisa de toda rodada, mesmo
que ela tenha falhado ou sido interrompida. Para cada item de `estado.criados`
com `removido: false`:

| `tipo` | Como remover | Só se |
|---|---|---|
| `banco` | `teste.banco.remover` do `sdd.json`, com `{nome}` | o nome começa pelo `prefixo` e **não** é o banco do `dev` |
| `branch` | **nunca remover** (regra do desenvolvedor) | só avisar: diga o nome no relato final e deixe a decisão com ele; marque `removido: false` e `mantido: true` |
| `pasta` | `rm -rf <nome>` | o caminho está **dentro** de `teste.pastaBuild` |
| `processo` | `kill <pid>` | o pid foi registrado pelo fluxo; nunca `kill -9` em processo do dono |

**Ao retomar uma rodada interrompida** (o VS Code fechou, a conversa caiu),
faça isto **antes de qualquer passo**: se há item em `criados` com `removido:
false` e o `passo` não é o de uma rodada em andamento que você mesmo acabou de
iniciar, rode esta limpeza e só então recrie o ambiente. Lixo de uma rodada
morta não pode ser confundido com o da atual.

Depois, **varra o que ficou sem registro**: rode o `teste.banco.listar` e
remova os bancos com o prefixo e o nome do card. **Branch nunca é apagado**,
nem os que o próprio fluxo criou. Marque cada item removido com `removido: true` no
`estado.json`. **Recuse remover qualquer nome que não tenha o padrão do fluxo
ou que bata com o `dev`** e avise o desenvolvedor, com o comando para ele
decidir. Se algo não saiu, diga o quê e como remover à mão; não deixe a
rodada seguinte descobrir.
