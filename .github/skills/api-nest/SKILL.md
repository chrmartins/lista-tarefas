---
name: api-nest
description: Ensina a adicionar endpoints e regras de domínio na API NestJS deste monorepo. Use ao criar ou alterar rotas, validação HTTP ou serviços da API.
---

# Endpoints da API

1. Coloque cada domínio em `apps/api/src/<feature>/`; conecte o controller e service no módulo da feature.
2. Deixe o controller traduzir a rota e o body em chamadas do service. Mantenha validação e regra de negócio no service.
3. Use tipos de `@lista-tarefas/contracts` para respostas e entradas aceitas, mas valide dados externos em runtime.
4. Use exceções Nest apropriadas para erros HTTP. Preserve o formato de erro já esperado pelos clientes.
5. Se o endpoint afeta o contrato público, atualize o contrato compartilhado e os testes HTTP.

## Referências e exemplo

- Controller: `apps/api/src/todos/todos.controller.ts`
- Regra/validação: `apps/api/src/todos/todos.service.ts`
- Registro do domínio: `apps/api/src/todos/todos.module.ts`
- Teste HTTP: `apps/api/test/todos.e2e-spec.ts`

O controller existente usa `@Get()` para `findAll()` e `@Post()` para `create(@Body() body: unknown)`. O service valida o título antes de alterar a lista e lança `BadRequestException` para entrada inválida.

## Evite

- Colocar regra de domínio ou parsing complexo no controller.
- Tratar `@Body()` como confiável só porque existe um tipo TypeScript.
- Guardar dados mutáveis em variável de módulo; o estado atual pertence ao provider da aplicação e vive apenas em memória.
- Usar imports relativos sem `.js` no backend ESM.
