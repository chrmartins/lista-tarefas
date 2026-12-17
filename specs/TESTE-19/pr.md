## Commit

feat(kanban): vários projetos no Kanban, com lista e rotas por id

Cada quadro vira um projeto com nome: a API lista, cria, renomeia e exclui, e a web mostra a lista na barra lateral e abre /kanban/<id>.
A migração board_project transforma o quadro atual em "Meu quadro", sem perder raias nem cartões.
Card TESTE-19 (specs/TESTE-19).

## PR

Vários projetos no Kanban (TESTE-19)

O que muda:
- Cada quadro é um projeto com nome (até 50 caracteres, único sem diferenciar caixa nem espaços nas pontas). O quadro atual vira "Meu quadro".
- A barra lateral lista os projetos; cada um abre em `/kanban/<id>`. `/kanban` leva ao primeiro, ou convida a criar o primeiro.
- Criar projeto na barra lateral; renomear pelo menu ⋯ do cabeçalho; excluir pela lixeira do cabeçalho, que abre um modal. Excluir é definitivo, sem Desfazer; o modal diz quantas raias e cartões somem.
- A API troca `GET /api/kanban` e `POST /api/kanban/lanes` por `/api/kanban/boards`. Mover cartão ou raia para outro projeto é recusado no servidor.

Ajustes pedidos depois da entrega (fora do fluxo SDD, com testes de componente e e2e atualizados):
- Menu lateral na ordem Tarefas, Mural, Kanban; os projetos ficam num submenu recolhível (padrão Collapsible do shadcn, novo em `components/ui/collapsible.tsx`), aberto só no Kanban ou pela seta.
- Página atual e projeto selecionado com um véu leve de 10% da cor do texto (6% no hover), no lugar do bloco forte.
- Excluir projeto saiu do menu ⋯ e virou lixeira com modal (`Dialog` ganhou `role="alertdialog"`); o foco volta à lixeira ao cancelar.
- Cartão do Kanban com altura mínima de 6,5rem (o dobro da anterior).
- `tema-claro.spec.ts`: o cálculo de contraste agora compõe fundos translúcidos e lê `color(srgb …)`.

Provas: 63 linhas em `specs/TESTE-19/*/evidencias.md` (62 provadas, 1 visual). Não provado por teste: o revisor não viu os testes novos da spec 03 falharem sem a mudança, e CA-7 e CA-11 da spec 01 foram conferidos só pela leitura.

Conferir na tela:
- Spec 02, CA-12: a barra lateral com o projeto selecionado e sob o mouse, nos temas claro e escuro (`localhost:3000/kanban`).
- Criar, renomear e excluir não têm critério visual, mas vale olhar o campo, o modal de exclusão e o submenu no localhost.

Antes de subir:
- Migração no banco de desenvolvimento: `pnpm --filter @lista-tarefas/api exec prisma migrate deploy`, depois `prisma migrate status`. Os testes não aplicam a migração no banco de desenvolvimento.
- API e web sobem juntas: a web nova não chama mais as rotas antigas.
- A lista de projetos é lida uma vez, sem polling: projeto criado ou excluído em outra aba só aparece ao recarregar, e a outra aba cai em "Projeto não encontrado".
- Fora do commit: `.vscode/`, que não está no `.gitignore`.

Decisões:
- Rotas de projeto ficam em `/kanban/boards/...`; raia e cartão continuam com a URL plana, porque o id já é global. Só criar raia leva o `boardId`.
- Nome único conferido no service, sob a trava que já serializa as escritas, e não por índice: `lower(name)` não entra no schema do Prisma, e `mode: 'insensitive'` trataria `%` e `_` como curinga.

Para depois:
- `apps/e2e/tests/jornada-tarefas.spec.ts` usa `.last()` (linhas 37 e 50) para achar as tarefas criadas.
- `apps/e2e/tests/acessibilidade.spec.ts` mede estilo e animação no navegador.
- `apps/web/src/domains/mural/aviso/use-undo-notice.ts` repete o relógio de `domains/todos/aviso/use-notice.ts`.
