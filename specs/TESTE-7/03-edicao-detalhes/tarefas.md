# Tarefas: edição no painel de detalhes

## Mapa
- Tocar: `apps/web/src/features/todos/todo-details.tsx` (criado na spec 02: modo edição, aviso), `apps/web/src/features/todos/todos-panel.tsx` (aviso ao trocar/fechar, seguir a tarefa quando a data muda), `apps/web/src/features/todos/use-todos.ts` (`patchTodo`, `updateTodo` com `UpdateTodoInput` completo, remover/incluir a tarefa nos caches de dia/semana), `apps/web/src/app/globals.css`
- Exemplo: o formulário de criação em `todos-panel.tsx` (`useForm`, `finalCreateTodoSchema`, mensagens de campo, `role="alert"`), `updateTodo` e as sessões (`session.updated`, `unqueried`) em `use-todos.ts`; contratos da spec 01 (`updateTodoSchema`, `descriptionSchema`)
- Testes atuais: `todos-race.test.tsx`, `todos-cache.test.tsx`, `agenda-consulta.test.tsx` (PATCH e reconciliação por id), `agenda-importancia.test.tsx`, os testes da spec 02; e2e: `jornada-agenda.spec.ts` (a jornada da spec 02 é estendida), `acessibilidade.spec.ts`, `telas.spec.ts`
- Cuidado (armadilha dos aprendizados): `patchTodo` hoje compara a resposta com `done`/`priority` apenas; `setQueriesData` só mapeia por id, então a tarefa que mudou de data ficaria na lista do dia antigo, precisa sair do cache dele; a lista do Dia não filtra por `plannedDate` na renderização; o POST/PATCH precisam atualizar também a chave da semana da faixa; mock de fetch pendente não reutiliza o mesmo `Response`
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/features/todos/detalhes-edicao.test.tsx`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`
- Telas: `WEB_PORT=3100 API_PORT=3101 TELAS_DIR=<abs>/specs/TESTE-7/telas/03-edicao-detalhes pnpm test:telas --grep "edicao-"` (gerador não sobrescreve: pasta nova ou vazia)

## 1. Dados

- [x] 1.1 `patchTodo`/`updateTodo` aceitam o `UpdateTodoInput` completo e conferem cada campo enviado na resposta; erro 4xx traz a mensagem do servidor, senão a genérica
- [x] 1.2 Cache: ao salvar com data nova, tirar a tarefa dos caches de intervalo que já não a contêm (dia antigo, semana) e incluí-la nos que passam a contê-la, registrando nas sessões; `['todos','all']` e a faixa atualizados
- [x] 1.3 `updateTodo` expõe erro por tarefa (não só o alerta global) e a trava por id continua valendo

## 2. Edição no painel

- [x] 2.1 Botão Editar no rodapé e modo edição: Título, Data planejada, Importância, Descrição (`maxLength` 50.000, 12 px), Salvar e Cancelar; foco no título
- [x] 2.2 Validação com `finalCreateTodoSchema` (título e data) com mensagem no painel; envio só dos campos alterados; descrição esvaziada envia `''`
- [x] 2.3 Esc (no painel e na área de texto) e Cancelar voltam à leitura; Salvar bem-sucedido volta à leitura com foco no painel; envio em andamento desabilita Salvar e Cancelar e é trava de clique duplo
- [x] 2.4 Contador "N/50.000" a partir de 49.000 (`aria-live="polite"`)
- [x] 2.5 Erro do PATCH: `role="alert"` no painel, edição e texto preservados
- [x] 2.6 Aviso inline `role="alertdialog"` "Descartar alterações?" (Descartar, Continuar editando, foco em Continuar editando) ao fechar ou trocar de tarefa com edição suja; sem alteração, sem aviso
- [x] 2.7 Data alterada: ao confirmar, `setDate` do novo dia no Dia, painel da tarefa aberto em leitura com foco
- [x] 2.8 `globals.css`: estilo da edição, contador, erro e aviso (paleta atual, `#262B3C`), sem estouro em 375 px

## 3. Testes

- [x] 3.1 Teste do CA-1: componente, Editar mostra os campos preenchidos, Salvar e Cancelar, foco no título
- [x] 3.2 Teste do CA-2: componente, Salvar envia só os campos alterados e a linha, o nome acessível e o rodapé refletem o novo valor; descrição vazia remove o sufixo e mostra "Sem descrição."
- [x] 3.3 Teste do CA-3: componente, Cancelar e Esc (também na área de texto) descartam sem PATCH e focam o painel
- [x] 3.4 Teste do CA-4: componente, contador surge em 49.000, mostra o limite em 50.000 e o texto colado maior é truncado
- [x] 3.5 Teste do CA-5: componente, título vazio/espaços e data apagada mostram a mensagem, sem PATCH, sem perder o texto
- [x] 3.6 Teste do CA-6: componente, falhas de rede, 400 com mensagem e 500 mantêm a edição e o texto, mostram o alerta no painel, e Salvar tenta de novo com sucesso
- [x] 3.7 Teste do CA-7: componente, PATCH pendente com clique duplo em Salvar envia um só e desabilita Salvar e Cancelar
- [x] 3.8 Teste do CA-8: componente, aviso `alertdialog` ao fechar/trocar com edição suja, foco em Continuar editando, os três desfechos, e nenhum aviso sem alteração
- [x] 3.9 Teste do CA-9: componente, salvar com data nova abre o Dia novo com painel aberto em leitura; o dia antigo não mostra mais a tarefa e a faixa atualiza as contagens
- [x] 3.10 Jornada e2e: em `jornada-agenda.spec.ts`, estender a jornada: Editar, descrição com link e quebra de linha, Salvar, ver o link, recarregar e conferir; editar e mudar a data e ver o painel seguir a tarefa; editar e fechar com o aviso de descartar (CA-8, CA-9, CA-10)
- [x] 3.11 Telas: `telas.spec.ts`, estados `edicao-campos`, `edicao-contador` (descrição perto de 50.000), `edicao-descartar` (aviso) e `edicao-erro` (falha ao salvar), desktop e celular, só escuro, com `page.route()` (CA-11)
