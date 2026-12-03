# Tarefas — campos planejados, importância e consulta por período

## 1. Contratos compartilhados

- [x] 1.1 Atualizar `Todo`, entradas e esquemas Zod para data planejada, importância e alteração isolada de `done` ou `priority`; permitir data omitida apenas no schema transitório de criação e exportar a API pública em `packages/contracts/src/index.ts`.
- [x] 1.2 Teste do CA-1: cobrir datas ISO válidas, vazias, malformadas e impossíveis, importâncias permitidas, criação transitória sem data e atualizações de um único campo em `packages/contracts/src/todo.test.ts`.

## 2. Serviço e HTTP

- [x] 2.1 Atualizar o service para criar e validar os novos campos, filtrar por intervalo inclusivo e alterar prioridade sem sobrescrever o restante da tarefa.
- [x] 2.2 Atualizar o controller para encaminhar `from` e `to` e preservar a separação entre HTTP e regra de domínio.
- [x] 2.3 Teste do CA-2 e CA-5: cobrir POST/GET HTTP com data explícita ou omitida, fallback UTC transitório, padrão de prioridade, datas inválidas, estado preservado e id não consumido em `apps/api/test/todos.e2e-spec.ts`.
- [x] 2.4 Teste do CA-3: cobrir GET completo, limites inclusivos, intervalo sem resultados, parâmetro parcial, data malformada/impossível e intervalo invertido em `apps/api/test/todos.e2e-spec.ts`.
- [x] 2.5 Teste do CA-4: cobrir PATCH de prioridade e conclusão, preservação cruzada de campos, prioridade inválida, id inválido/inexistente e ausência de mutação em `apps/api/test/todos.e2e-spec.ts`.
- [x] 2.6 Atualizar fixtures e expectativas dos testes atuais da API, contracts, web e Playwright para incluir `plannedDate` e `priority`, preservando seus nomes, casos e expectativas preexistentes.
- [x] 2.7 Rodar apenas os testes focados de contracts e API desta entrega; build, lint, typecheck e suíte integral ficam para o verificador.
