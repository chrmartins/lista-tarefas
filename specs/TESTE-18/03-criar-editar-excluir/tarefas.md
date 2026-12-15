## Mapa
- Tocar: `domains/mural/quadro/{mural-board,mural-header}.tsx`, `domains/mural/recado/` (`note-card.tsx`, `note-editor.tsx`, `note-menu.tsx`, `color-swatches.tsx`), `domains/mural/aviso/` (`use-undo-notice.ts`, `mural-notice.tsx`), `domains/mural/dados/` (`mural-api.ts` com `postNote`, `patchNote`, `deleteNote`, `restoreNote`; `use-note-actions.ts`), `domains/mural/lib/geometria.ts` (primeiro espaço livre), `mural.css`, `lib/write-queue.ts` (+ `write-queue.test.ts`, vindos de `domains/kanban/dados/`), imports em `domains/kanban/dados/{use-lane-actions,use-card-move}.ts`, `apps/e2e/tests/jornada-mural.spec.ts`, `DESIGN.md`.
- Exemplo: `domains/kanban/quadro/kanban-toolbar.tsx` (botão fantasma), `domains/kanban/cartao/card-menu.tsx` (`MenuButton floating` com `close`), `domains/kanban/dados/use-lane-actions.ts` (otimista, reverter só o que a ação mexeu, 404 recarrega), `domains/todos/aviso/{use-notice.ts,todo-notice.tsx}` (relógio do aviso e Desfazer), `domains/todos/tests/` com relógio falso (ver `aprendizados.md`, TESTE-10 e TESTE-11), protótipo `mural.html` (`startEdit`, `finishEdit`, `freeSpot`, `.note-bar`, `.note-menu`, `.toast`).
- Testes atuais: `domains/kanban/dados/write-queue.test.ts` (só muda de pasta), `domains/kanban/tests/*` (devem passar sem mudar depois da troca do import), `domains/mural/tests/*` da 02, `components/menu-button` usado pelo Kanban.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e tests/jornada-mural.spec.ts`.
- Feito além do mapa: `quadro/use-mural-flow.ts` (edição, foco, aviso), `mural-edicao.css` (limite de 250 linhas), `tests/mural-api.ts` (servidor falso) e `onOpenChange` opcional no `components/menu-button.tsx`.

## 1. Base

- [x] 1.1 Mover `write-queue.ts` e o teste para `lib/`; Kanban importa de `@/lib/write-queue`; suíte do Kanban sem mudar expectativa
- [x] 1.2 `mural-api.ts`: `postNote`, `patchNote`, `deleteNote`, `restoreNote` (4xx com a mensagem do servidor, 5xx genérica)
- [x] 1.3 `lib/geometria.ts`: `firstFreeSpot(notes, larguraRem)`
- [x] 1.4 Teste do CA-1 (unitário, `geometria.test.ts`): mural vazio, espaço entre dois recados, linha cheia (vai para a próxima), mural cheio (abaixo do mais baixo), largura estreita — falhou sem a mudança

## 2. Edição

- [x] 2.1 "+ Novo recado" no cabeçalho; rascunho em edição; rolar até ele
- [x] 2.2 `note-editor.tsx` (campo, barra, Esc, Ctrl/⌘+Enter, Pronto, clique fora) e `color-swatches.tsx`
- [x] 2.3 `use-note-actions.ts`: criar, salvar texto, mudar cor, excluir, restaurar, com fila por recado, reversão e alerta
- [x] 2.4 Teste do CA-1 (componente, `tests/mural-criar.test.tsx`): clique cria um rascunho com o campo focado e a barra; segundo clique fecha o primeiro e deixa um só rascunho; `scrollIntoView` chamado — falhou sem a mudança
- [x] 2.5 Teste do CA-2 (componente, `tests/mural-editar.test.tsx`): clique no texto abre o campo com o texto, cursor no fim, `maxLength` 280 e colagem cortada; barra com cinco cores (a atual pressionada, com ✓), Excluir e Pronto — falhou sem a mudança
- [x] 2.6 Teste do CA-3: Esc, Ctrl+Enter, ⌘+Enter, Pronto e clique fora salvam com `PATCH { text }` aparado; sem mudança, nenhum `fetch`; foco no texto nos três primeiros — falhou sem a mudança
- [x] 2.7 Teste do CA-4: cor pela barra e por "Mudar cor": `data-color` muda antes da resposta, `aria-pressed` e ✓ mudam, `PATCH { color }` — falhou sem a mudança
- [x] 2.8 Teste do CA-5: rascunho com texto faz `POST` com texto, cor, `x`, `y`, 14x14 e troca o id; vazio não faz pedido, anuncia "Recado vazio descartado." e foca "+ Novo recado" — falhou sem a mudança
- [x] 2.9 Teste do CA-6: recado salvo esvaziado faz `DELETE`, mostra o aviso e o Desfazer devolve o texto anterior — falhou sem a mudança

## 3. Menu, excluir e Desfazer

- [x] 3.1 `note-menu.tsx` (⋯ "Ações do recado" com "Mudar cor" e "Excluir"); `use-undo-notice.ts` e `mural-notice.tsx`
- [x] 3.2 Teste do CA-7 (componente, `tests/mural-menu.test.tsx`): Enter no ⋯ abre o painel com os itens, `aria-expanded`, Esc fecha e devolve o foco ao ⋯ — falhou sem a mudança
- [x] 3.3 Teste do CA-8 (componente, relógio falso, `tests/mural-excluir.test.tsx`): Excluir pela barra e pelo menu: recado some antes da resposta, `DELETE`, aviso com "Desfazer", foco em "+ Novo recado"; some em 8 s; hover e foco pausam e recomeçam 8 s; teto de 50 s; segunda exclusão troca o aviso — falhou sem a mudança
- [x] 3.4 Teste do CA-9: Desfazer chama `restore`, o recado volta com os mesmos `x`, `y`, tamanho, cor e `z`, o foco vai ao ⋯ dele; 500 e rede mostram alerta e mantêm o botão; 410 mostra alerta e encerra o aviso — falhou sem a mudança
- [x] 3.5 Teste do CA-10 (componente, `tests/mural-erros.test.tsx`): para criar, texto, cor e excluir, 400, 500 e rede revertem e mostram o alerta com o texto do recado; 404 tira o recado e busca a lista de novo — falhou sem a mudança
- [x] 3.6 Teste do CA-11: texto e cor seguidos com a primeira resposta atrasada: os pedidos saem na ordem e a tela fica com os dois valores novos — falhou sem a mudança

## 4. No navegador

- [x] 4.1 Jornada e2e (estende "Jornada: mural"): cria um recado por "+ Novo recado" digitando como pessoa, Ctrl+Enter, recarrega e ele continua; edita o texto e troca a cor pela barra, recarrega e continua; abre o ⋯ pelo teclado (Tab, Enter, Tab pelos itens, Esc); exclui pelo ⋯, o aviso aparece, Desfazer o traz de volta no mesmo lugar; exclui de novo e espera o aviso sumir; recarrega e ele não volta (CA-1, CA-3, CA-4, CA-7, CA-8, CA-9)
- [x] 4.2 `DESIGN.md`: edição no papel, ⋯ do recado, Excluir sem confirmação com Desfazer (por que é diferente das tarefas e do Kanban)

## 5. Ajuste: recado vazio fica salvo
- [x] 5.1 API: aceitar texto vazio ou só com espaços (gravado como vazio) ao criar e atualizar; manter 400 para 281 caracteres, NUL e não texto; atualizar o teste HTTP do CA-3 da spec 01 e o esquema de contratos
- [x] 5.2 Teste do CA-3 (spec 01): texto vazio e só com espaços criam e atualizam com 201/200 e gravam ""; 281, NUL e não texto seguem 400 (HTTP em `notes.e2e-spec.ts` e esquema em `note.test.ts`) — falhou sem a mudança
- [x] 5.3 Web: rascunho fechado vazio faz o `POST` com texto vazio e fica no mural (sem "Recado vazio descartado."); recado salvo esvaziado faz `PATCH` com texto vazio, sem excluir nem aviso
- [x] 5.4 Teste do CA-5: fechar o rascunho sem texto envia `POST` com texto "" e o recado continua com o id do servidor (e o CA-1 do segundo clique com rascunho vazio, que agora salva o primeiro) — falhou sem a mudança
- [x] 5.5 Teste do CA-6: apagar o texto de um recado salvo e fechar envia `PATCH` com texto "" e não mostra aviso de exclusão — falhou sem a mudança
- [x] 5.6 Recado vazio na tela mostra o papel sem texto (nome acessível "Recado vazio"); atualizar a jornada e o DESIGN.md (regra do vazio) e rodar os testes do mural
