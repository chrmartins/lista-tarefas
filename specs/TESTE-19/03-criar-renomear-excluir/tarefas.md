## Mapa
- Tocar: em `apps/web/src/domains/kanban/`: `projetos/novo-projeto.tsx`, `renomear-projeto.tsx`, `excluir-projeto.tsx`, `use-project-actions.ts` (criar, renomear, excluir otimista), `projeto-vazio.tsx`, `project-list.tsx`; `dados/kanban-api.ts` (`postProject`, `patchProject`, `removeProject`); `quadro/kanban-header.tsx`; CSS do domínio (`kanban.css`); `DESIGN.md`.
- Exemplo: `raia/rename-lane.tsx` e `raia/delete-lane-confirm.tsx` (campo, `alertdialog`, foco em Cancelar, Esc), `raia/lane-menu.tsx` com `MenuButton`, `dados/use-lane-actions.ts` (escrita otimista e reversão), `raia/new-lane-form.tsx` (mensagem de nome vazio, foco ao fechar).
- Testes atuais: `domains/kanban/tests/raias-editar.test.tsx`, `raias-erros.test.tsx` (padrões de renomear/apagar e de erro), `app/app-shell.test.tsx`, `apps/e2e/tests/jornada-kanban.spec.ts`, `layout-kanban-menus.spec.ts` (menu ⋯ dentro de área com rolagem), `alvos-de-toque.spec.ts`.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/domains/kanban/tests/projetos-{criar,editar,excluir}.test.tsx src/app/app-shell-projetos.test.tsx`; `WEB_PORT=3100 API_PORT=3101 pnpm test:e2e jornada-kanban`.

## 1. Criar projeto
- [x] 1.1 `kanban-api.ts`: `postProject(name)`, `patchProject(id, name)`, `removeProject(id)` com `RejectedError` e mensagens do servidor.
- [x] 1.2 `novo-projeto.tsx`: botão vira campo, Enter cria (travado durante o envio), Esc cancela e devolve o foco ao botão, erro embaixo com `aria-invalid`.
- [x] 1.3 Depois de criar: invalidar a lista, `router.push('/kanban/<id>')`, foco no `h2` do projeto novo, gaveta do celular fecha.
- [x] 1.4 Teste do CA-1: o clique abre o campo com foco e `maxLength` 50; Esc fecha sem POST e o foco volta ao botão. — falhou sem a mudança
- [x] 1.5 Teste do CA-2: vazio mostra "Dê um nome ao projeto" sem POST; resposta 409 mostra "Já existe um projeto com esse nome" e a lista não ganha item. — falhou sem a mudança
- [x] 1.6 Teste do CA-3: Enter faz o POST com o nome aparado, navega para `/kanban/<id>` e leva o foco ao título. — falhou sem a mudança
- [x] 1.7 Teste do CA-4: Enter duas vezes dá um POST só; com 500 o campo continua com o texto e aparece o aviso. — falhou sem a mudança

## 2. Menu e renomear
- [x] 2.1 `kanban-header.tsx`: ⋯ "Ações do projeto" com "Renomear" e "Excluir projeto" (`MenuButton`), sempre à vista.
- [x] 2.2 `renomear-projeto.tsx`: campo no título com "Salvar"/"Cancelar", Enter e Esc, foco volta ao ⋯, atualiza o título e a lista.
- [x] 2.3 Teste do CA-5: menu com os dois itens na ordem, ⋯ visível sem hover e Esc devolve o foco ao ⋯. — falhou sem a mudança
- [x] 2.4 Teste do CA-6: Enter e "Salvar" mandam o PATCH com o nome aparado; título e lista mostram o novo nome; foco no ⋯. — falhou sem a mudança
- [x] 2.5 Teste do CA-7: Esc e "Cancelar" não enviam e devolvem o foco ao ⋯; vazio e repetido (409) mostram o erro e mantêm o campo. — falhou sem a mudança

## 3. Excluir e estado vazio
- [x] 3.1 `excluir-projeto.tsx`: `alertdialog` com texto e contagens, foco em "Cancelar", Esc cancela.
- [x] 3.2 `use-project-actions.ts`: remoção otimista da lista, DELETE, navegação ao anterior/seguinte e foco no título; reversão e `Alert` se falhar; último projeto leva ao estado vazio.
- [x] 3.3 `projeto-vazio.tsx`: botão "Novo projeto" abre o campo da barra com foco (abre a gaveta no celular).
- [x] 3.4 Teste do CA-8: texto exato com "2 raias e 5 cartões" (e singular quando 1), foco em "Cancelar", Esc e "Cancelar" fecham sem DELETE. — falhou sem a mudança
- [x] 3.5 Teste do CA-9: confirmar manda DELETE, tira da lista na hora, navega ao anterior (ao seguinte quando era o primeiro) e foca o título. — falhou sem a mudança
- [x] 3.6 Teste do CA-10: excluir o único projeto mostra o estado vazio e nenhum botão "Nova raia"/"Novo cartão". — falhou sem a mudança
- [x] 3.7 Teste do CA-11: DELETE recusado devolve o projeto à lista no mesmo lugar, a rota não muda e o `alert` mostra o motivo. — falhou sem a mudança
- [x] 3.8 Teste do CA-12: "Novo projeto" do estado vazio abre o campo com foco. — falhou sem a mudança

## 4. Jornada, celular e DESIGN.md
- [x] 4.1 Jornada e2e (`jornada-kanban.spec.ts`, passos novos): cria dois projetos pela barra lateral, cria cartão em cada, troca, renomeia, recarrega; exclui o segundo com confirmação e cai no anterior; exclui o último e vê o estado vazio e cria de novo pelo botão "Novo projeto" (CA-1, CA-3, CA-6, CA-8, CA-9, CA-10, CA-12). Nomes únicos com `Date.now()`; limpar projetos criados pelo teste no fim (a lista do e2e é compartilhada).
- [x] 4.2 Jornada no celular a 375 px: abre a gaveta, "+ Novo projeto", cria; a gaveta fecha e o quadro novo abre; o ⋯ continua à vista e com alvo de 44 px (CA-3, CA-5).
- [x] 4.3 Menu ⋯ do projeto fica inteiro na janela em 375 px e 1280 px (`layout-kanban-menus.spec.ts`, mesmo padrão dos menus do cartão e da raia).
- [x] 4.4 `DESIGN.md`: regras de criar, renomear e excluir projeto (foco, mensagens, exclusão definitiva com contagem, nome único), cada uma com o porquê.
