---
name: sdd-mapear-projeto
description: Mapeia o repositório uma vez para o fluxo SDD - gera o AGENTS.md, o specs/sdd.json (ambiente do dev e de teste, suítes) e de 3 a 8 skills do projeto em .github/skills/. Use quando o desenvolvedor pedir /sdd-mapear-projeto ou ao começar a usar o SDD num repositório.
---

# Mapear o projeto

Roda **uma vez por repositório** (de novo só se o projeto mudar muito). Você
só cria e edita arquivos de documentação e configuração do fluxo; **não altera
código da aplicação**. Sem commit, push nem troca de branch.

## 1. Estude o repositório

- Leia o `README`, os manifestos (`package.json`, `pom.xml`…), as pastas, os
  arquivos de configuração e uma amostra do código de cada camada (telas,
  serviços, repositórios, testes, migrações) para ver como o time faz.
- Descubra os comandos que provam que o código está certo (build, lint, tipos,
  testes unitários, de componente e de integração) e **rode-os uma vez** para
  confirmar que funcionam. Se as portas estiverem ocupadas pelo servidor do
  desenvolvedor, não mate o processo: use as portas de teste do `sdd.json`
  (passo 3).
- Veja se há `.env.example`, `docker-compose` ou scripts de banco: dizem onde
  o dev roda. **Não leia `.env`** nem outros segredos.

## 2. Gere ou atualize o `AGENTS.md` na raiz

Se já existir, melhore em vez de reescrever. Até umas 80 linhas:

- **Visão geral**: o que faz, stack e versões.
- **Estrutura**: onde fica cada coisa.
- **Comandos**: instalar, rodar, build, lint, tipos, testes (cada nível), com a
  pasta de onde roda. Inclua: como rodar os testes de **um módulo só**; as
  **portas** da aplicação e as variáveis para trocá-las; o comando que
  **aplica migrações** no banco de desenvolvimento e se os testes usam banco
  separado (a migração nova não chega ao de desenvolvimento sozinha); se o
  build dos testes grava na mesma pasta do servidor de desenvolvimento.
- **Testes**: "Sem navegador automatizado: o que depende de layout é conferido
  pelo desenvolvedor (critério `(visual)`)" e quais níveis o projeto tem
  (skill `sdd-testes`).
- **Convenções** e **Padrões antigos a evitar**.
- **Fluxo SDD**: "As specs ficam em `specs/<card>/` (skill `sdd-spec`)."

## 3. Gere o `specs/sdd.json` (ambiente isolado do fluxo)

Parta do modelo em `.github/skills/sdd-spec/modelos/sdd.json`. Preencha com o
que o repositório mostra, sem inventar: valor que você não sabe fica de fora e
vai para a lista do resumo.

- `dev`: portas, banco e pasta de build que o **dono** usa no dia a dia (scripts
  `dev`, `.env.example`, `docker-compose`). O fluxo só **lê** isto, para saber o
  que nunca tocar.
- `teste`: portas **diferentes** das de `dev`, pasta de build própria, banco de
  teste com prefixo `sdd_` (comandos `criar`, `remover`, `listar` do banco que o
  projeto usa; SQLite ou banco em memória também servem) e o `env` que injeta
  tudo nos comandos. Se os scripts do projeto **não deixam** trocar porta,
  pasta de build ou banco por variável, diga no resumo: o primeiro card que
  precisar propõe a mudança ao dono (`[config-global]`), e até lá o fluxo não
  roda testes no ambiente do dev.
- `suites`: cada comando de teste do `AGENTS.md` e quando é obrigatório
  (`sempre`, `com-tela`).
- `sensiveis`: só se o projeto usa nomes diferentes dos padrões.

Sem segredo no arquivo: ele vai para o git (use o nome da variável). Confira
com a fase `ambiente` da skill `sdd-portoes`, feita à mão.

## 4. Gere de 3 a 8 skills em `.github/skills/<nome>/SKILL.md`

Uma por **assunto que se repete** (criar um endpoint, escrever um teste de
componente, acessar o banco, tratar erros, estilo de tela…), com `name` igual à
pasta e `description` dizendo o que ensina e quando usar. Cada uma, em até umas
80 linhas: o passo a passo, os arquivos de referência com o caminho, um exemplo
curto tirado do código e o que evitar. Não repita o `AGENTS.md`. Não crie skill
com prefixo `sdd-`.

## 5. Termine com um resumo

Liste os arquivos criados e alterados, cada comando com `✓` (rodou e passou),
`✗` (falhou, com o motivo) ou `?` (não rodou), o que **não conseguiu
descobrir** (campos do `sdd.json` em branco) e se o projeto consegue trocar
porta, build e banco por variável. Lembre o desenvolvedor de revisar e
commitar.
