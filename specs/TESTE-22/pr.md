PR BLOQUEADO: test:qa (obrigatória, não rodou: o test:qa não foi executado; a jornada de tarefas (CA-13) passou só pelo test:e2e)

## Commit

feat(todos): limpar concluídas de uma vez (TESTE-22)

Botão "Limpar concluídas" no Dia e na Semana, com confirmação e aviso de quantas saíram.
API: POST /api/todos/clear-completed apaga logicamente só as concluídas da conta; 402 no modo leitura.
Ajuste visual: botão com borda e texto normal; regra nova no DESIGN.md com o motivo.

## PR

feat(todos): limpar concluídas de uma vez (TESTE-22)

### O que muda

- Dá para apagar de uma vez as concluídas à vista no Dia ou na Semana, em vez de uma a uma.
- A confirmação diz quantas saem; cancelar, ou Esc, não apaga nada.
- O botão só aparece com uma concluída à vista; no modo leitura (assinatura vencida) fica desabilitado.
- A API apaga só as tarefas da própria conta que estão concluídas (exclusão lógica, como a da tarefa) e ignora os demais ids sem erro.
- Depois de limpar, a lista e a faixa de dias atualizam e o aviso diz "N tarefas concluídas removidas.".

### Provas

Provas: 13 de 13 critérios provados, 1 visual para conferir (14 no total).
Tabela em specs/TESTE-22/evidencias.md. Ninguém conferiu o visual do botão (CA-14) no navegador: cor, estado desabilitado e 44 px no toque seguem sem prova visual; o contraste foi conferido só pelos valores dos tokens, sem ferramenta de medição.

### Suítes

- Rodaram: testes (contracts 63, api 295, web 705), e2e (109 testes).
- Não rodaram: test:qa (obrigatória; falta rodar, com o pnpm dev desligado ou numa cópia, pois ele compila e usa o build do dev), test:telas (não pedido).

Os testes e o e2e rodaram antes do ajuste visual do botão. Depois dele rodaram só o vitest do web (`limpar-concluidas.test.tsx` e `estrutura.test.ts`, 21 testes), o typecheck e o oxlint do web. A suíte inteira e o e2e rodam de novo quando o desenvolvedor encerrar os ajustes.

### Conferir na tela

- CA-14 (visual), no localhost:
  - Dia e Semana com uma concluída: botão com moldura fina e texto normal, à direita de "Minha lista", com vão da contagem; hover e foco.
  - 44 px de altura no toque.
  - Modo leitura nos dois temas: no tema claro `--color-muted` é quase igual a `--color-ink`, então só o cursor `not-allowed` distingue o botão desabilitado.
  - Busca: usa a mesma classe `.list-heading`, que ganhou quebra de linha e espaço entre colunas; conferir se o layout dos resultados mudou.

### Depois do merge

- Migração: nenhuma (o schema do Prisma não mudou).
- Variáveis de ambiente: nenhuma.
- Deploy: API antes do web. A tela nova chama `POST /api/todos/clear-completed`, rota que só existe na API nova; sem ela o botão mostra erro. Não conferi a configuração de deploy no Railway.

### Decisões

- Modo leitura: o botão fica à vista e desabilitado (não some), para a pessoa saber que a ação existe.
- Botão com borda e texto normal, não fantasma: a versão cinza não foi vista no localhost (pedido do desenvolvedor); a regra no DESIGN.md traz o motivo.
- Sem "Desfazer": a exclusão continua restaurável no servidor por 60 s, mas a tela não tem caminho para isso.

### Para depois

- `package.json` (linha 20, `test:qa`): a lista de jornadas não inclui `apps/e2e/tests/jornada-tarefas.spec.ts`, então a jornada de tarefas nunca vai em câmera lenta. Já era assim na Base.
- `apps/e2e/tests/alvos-de-toque.spec.ts` (linha 11): lê `time[datetime]` com `getAttribute`, que não espera; a tarefa pode ser criada antes de a data existir. Já existia na Base.
- `apps/e2e/tests/jornada-tarefas.spec.ts` (linhas 39 e 52): usa `.last()` para achar a tarefa criada; o certo é localizar pelo título. Já existia na Base.
