---
name: contratos-typescript
description: Explica como definir e publicar tipos compartilhados entre API e web neste monorepo. Use ao criar ou alterar payloads e modelos de domínio consumidos por mais de um pacote.
---

# Contratos compartilhados

1. Defina interfaces e tipos em `packages/contracts/src/<assunto>.ts`.
2. Exporte a API pública em `packages/contracts/src/index.ts`.
3. Importe nos consumidores pelo pacote `@lista-tarefas/contracts`, não por caminhos internos do workspace.
4. Use os contratos para tipagem estática da API e web; valide em runtime todo dado que chega por HTTP.
5. Atualize testes da API e web quando mudar a forma ou semântica de um contrato.
6. Rode `pnpm typecheck`, `pnpm test` e `pnpm build` da raiz.
7. O pacote aponta para `dist/` (`main` e `types`): API e web leem o build, não o `src`. Ao rodar o teste de um pacote sozinho (`pnpm --filter @lista-tarefas/api test`), compile antes com `pnpm --filter @lista-tarefas/contracts build`, senão o teste usa um contrato antigo. O `pnpm test` da raiz já faz isso (o Turbo roda `^build`).

## Referências e exemplo

- Modelo: `packages/contracts/src/todo.ts`
- Exportações: `packages/contracts/src/index.ts`
- Consumidores: `apps/api/src/todos/todos.service.ts`, `apps/web/src/domains/todos/dados/use-todos.ts`

O `Todo` define `id`, `title`, `done` e `createdAt`; `CreateTodoInput` contém `title`. Ambos são reexportados por `index.ts` e usados por API e web.

## Evite

- Duplicar a mesma interface em cada app.
- Importar via `../../packages/contracts/src/...`; use o nome do pacote.
- Tratar uma resposta JSON como validada só por declarar seu tipo.
- Alterar resposta ou payload sem atualizar testes de contrato e consumidores.
