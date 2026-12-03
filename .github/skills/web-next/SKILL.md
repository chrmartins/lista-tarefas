---
name: web-next
description: Ensina a implementar telas e funcionalidades no Next.js App Router deste monorepo. Use ao criar componentes, hooks, estados de carregamento ou chamadas à API no web.
---

# Funcionalidades web

1. Use `apps/web/src/app/` para rotas/layout e `apps/web/src/features/<feature>/` para UI e hooks da funcionalidade.
2. Separe IO/estado do componente quando houver fluxo assíncrono; componente apresenta estados e encaminha eventos.
3. Acesse a API por caminho relativo `/api/...`; `next.config.ts` faz rewrite para a API e permite mudar a porta via `API_PORT`.
4. Tipos de payload vêm de `@lista-tarefas/contracts`. Tipos não validam a resposta em runtime; trate respostas externas como dados não confiáveis.
5. Exponha carregamento, erro e sucesso na UI. Associe labels aos campos e use roles/atributos ARIA adequados.
6. Consulte `apps/web/AGENTS.md` e a documentação instalada do Next em `node_modules/next/dist/docs/` antes de alterar código Next.

## Cuidados da interface

- Ao precisar preservar uma trava síncrona de envio duplo, confira quando a validação do formulário cede o controle: no formulário atual, `getValues()` e `safeParse` validam no evento antes de iniciar o POST.
- No Tailwind v4 atual, `globals.css` importa `theme.css` e `utilities.css` sem preflight para preservar o reset; mantenha regras base em camada para não sobrepor utilidades.
- Com movimento reduzido, `animation: none` cancela sem `animationend`: limpe estados que dependem do evento e não crie saídas dependentes dele. Animações iniciadas por `element.animate()` precisam ser canceladas explicitamente quando a preferência muda.
- Um filtro selecionado não deve depender apenas da cor: o atual inclui marca decorativa `aria-hidden`, preservando o nome acessível.

## Referências e exemplo

- Página: `apps/web/src/app/page.tsx`
- Componente e hook: `apps/web/src/features/todos/todos-panel.tsx`, `apps/web/src/features/todos/use-todos.ts`
- Integração de API: `apps/web/src/features/health/use-api-health.ts`
- Rewrite: `apps/web/next.config.ts`

`TodosPanel` mantém o texto digitado e delega criação a `useTodos`; o hook chama `/api/todos`, atualiza a lista e devolve erros para a UI.

## Evite

- Fazer chamadas de API durante renderização.
- Duplicar tipos de domínio ou embutir a porta da API em URLs usadas pelo navegador.
- Limpar o formulário em falha ou esconder mensagens de erro.
- Ignorar corridas entre carregamento inicial e escrita; mantenha a reconciliação por ID quando aplicável.
