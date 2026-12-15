# Mural: modelo de dados e API dos recados

Card: TESTE-18
Base: 752ce32a81af80a6fc51197913222301ad7a707e

## Contexto

O card cria a tela "Mural", com recados em post-its que a pessoa arrasta, redimensiona, pinta e exclui com Desfazer (protótipo aprovado em `specs/TESTE-18/prototipo/`). Esta primeira entrega é o fundamento: a tabela dos recados, os contratos e as rotas REST, no padrão do módulo do Kanban (advisory lock, ids validados, mensagens nos contratos) e da exclusão lógica das tarefas (TESTE-10). As telas vêm nas specs 02 a 05.

## O que muda

- `schema.prisma`: enum `NoteColor` (`amarelo`, `rosa`, `menta`, `ceu`, `pessego`) e modelo `Note`: `id`, `text` (`VARCHAR(280)`), `color`, `x`, `y`, `width`, `height` (`Float`, em rem), `z` (`Int`, camada), `position` (`Int`, ordem da grade do celular), `createdAt`, `updatedAt`, `deletedAt` (nulo = ativo), índice em `position`. Migração `*_mural` commitada.
- `packages/contracts/src/note.ts` (publicado pelo `index.ts`): tipo `Note`, `NoteColor`, `NOTE_COLORS`, limites (`MAX_NOTE_TEXT_LENGTH = 280`, largura 10 a 28, altura 8 a 24, `x` 0 a 100, `y` 0 a 1000, tamanho padrão 14x14), esquemas Zod de criar, atualizar e mover, e as mensagens de erro.
- Módulo Nest `apps/api/src/notes/` (`notes.module.ts`, `notes.controller.ts`, `notes.service.ts`), registrado no `AppModule`:
  - `GET /api/notes` → `Note[]` ativos, por `position` e depois `id`;
  - `POST /api/notes` `{ text, color?, x, y, width?, height?, position? }` → 201 `Note` (cor padrão `amarelo`, tamanho padrão 14x14, `z` acima de todos, `position` no fim ou no índice pedido);
  - `PATCH /api/notes/:id` `{ text?, color?, x?, y?, width?, height?, front? }` → 200 `Note` (só grava o que veio; mexer em `x`, `y`, `width`, `height` ou mandar `front: true` põe o recado acima de todos);
  - `POST /api/notes/:id/move` `{ position }` → 200 `Note[]` (ordem da grade, renumerada 0..n-1);
  - `DELETE /api/notes/:id` → 204 (exclusão lógica);
  - `POST /api/notes/:id/restore` → 200 `Note` (até 60 s depois de excluir; 409 se não está excluído, 410 depois do prazo).
- Toda escrita roda numa transação com trava consultiva própria do mural (`pg_advisory_xact_lock`), para `z` e `position` não repetirem com pedidos simultâneos; a purga dos excluídos há mais de 60 s roda nas escritas, como em `todos.service.ts`.
- `apps/api/scripts/test-db.mjs`: `truncateNotes`, chamado no preparo do banco `e2e`; `test/support/db.ts`: `resetNotes`.

## Fora do escopo

- Telas (specs 02 a 05).
- Limite de quantidade de recados, busca, prazo, fixar, transformar em tarefa ou cartão (fora do card).
- Sincronizar duas abas abertas ao vivo: a última escrita vale; a outra aba vê o resultado ao recarregar.

## Critérios de aceite

- **CA-1** Dado recados ativos e excluídos no banco, quando o cliente faz `GET /api/notes`, então recebe 200 com só os ativos, ordenados por `position` e depois `id`, cada um com `id`, `text`, `color`, `x`, `y`, `width`, `height`, `z`, `position`, `createdAt` e `updatedAt`; sem recados, recebe `[]`
- **CA-2** Dado um corpo válido, quando o cliente faz `POST /api/notes`, então recebe 201 com o recado criado: texto aparado, cor pedida (ou `amarelo`), `x` e `y` pedidos, tamanho pedido (ou 14x14), `z` maior que o de todos os outros e `position` no fim; com `position: 0`, o recado entra no início e os outros descem uma posição
- **CA-3** Dado um texto com 281 caracteres, com o caractere NUL ou que não é texto, quando o cliente cria ou atualiza um recado, então recebe 400 com a mensagem do texto e nada muda no banco; texto vazio ou só com espaços é aceito e gravado como vazio (ajuste do dono)
- **CA-4** Dado uma cor fora das cinco, uma largura fora de 10 a 28, uma altura fora de 8 a 24, um `x` fora de 0 a 100, um `y` fora de 0 a 1000 ou um número enviado como texto ou `null`, quando o cliente cria ou atualiza um recado, então recebe 400 com a mensagem do campo e nada muda no banco
- **CA-5** Dado um recado, quando o cliente faz `PATCH` com parte dos campos, então só esses campos mudam; mudar `x`, `y`, `width` ou `height`, ou mandar `front: true`, põe o `z` dele acima do de todos; mudar só `text` ou `color` mantém o `z`; corpo vazio ou com `z`, `position`, `id` ou outra chave desconhecida recebe 400
- **CA-6** Dado três recados, quando o cliente faz `POST /api/notes/:id/move` com `{ position }`, então recebe 200 com a lista na nova ordem e as posições gravadas ficam 0, 1, 2; posição negativa, fracionária ou maior que a última recebe 400
- **CA-7** Dado um recado, quando o cliente o exclui (`DELETE`, 204) e o restaura em até 60 s (`POST …/restore`), então ele volta com o mesmo `id`, texto, cor, `x`, `y`, `width`, `height`, `z` e `position`; excluir de novo um recado excluído dá 404, restaurar um recado ativo dá 409, restaurar depois de 60 s dá 410, e um recado excluído há mais de 60 s sai do banco na escrita seguinte
- **CA-8** Dado um id que não é inteiro positivo (`abc`, `0`, `-1`, `1.5`), quando o cliente usa `PATCH`, `DELETE`, `move` ou `restore`, então recebe 400; com um id inteiro que não existe (inclusive acima do maior `Int` do PostgreSQL), recebe 404
- **CA-9** Dado o banco com tarefas e com o quadro do Kanban, quando a migração do mural é aplicada, então as linhas e colunas de `Todo`, `Board`, `Lane` e `Card` ficam iguais, só a tabela `Note` é criada e o `prisma migrate diff` contra o `schema.prisma` sai vazio
- **CA-10** Dado vários pedidos ao mesmo tempo, quando o cliente cria cinco recados e manda `front: true` em paralelo, então nenhum `z` e nenhuma `position` se repetem (acréscimo)

## Decisões do desenvolvedor

- Ajuste do dono (2026-12-15): "pode criar vazio" — recado sem texto é válido e fica salvo no mural; substitui a resposta da pergunta 3 (recado salvo que fica vazio vira exclusão com Desfazer) e o descarte do rascunho vazio.
- Spec aprovada pelo dono em 2026-12-14, dividida em 5 specs (01 API e dados, 02 tela, 03 criar/editar/excluir, 04 arrastar/redimensionar, 05 celular), com as respostas sugeridas às 4 perguntas:
- Posição e tamanho em rem; mural mais estreito mostra o recado encostado sem gravar; Desfazer por exclusão lógica + restore em até 60 s (pergunta 1).
- Tela de toque a partir de 768 px (tablet) também usa a grade do celular (pergunta 2, ver 05).
- Recado salvo que fica vazio vira exclusão com Desfazer, devolvendo o texto anterior (pergunta 3, ver 03).
- Pontos do fundo no claro em `#9B93A4`, token `--color-mural-dot`, segunda exceção à paleta (pergunta 4, ver 02).
- Desenho aprovado pelo dono em `specs/TESTE-18/prototipo/` (variante B): vale para todas as specs do card.
- Cores dos recados: Amarelo `#EFE3AC`, Rosa `#F0CAD6`, Menta `#C5E4D4`, Céu `#C6D8EE`, Pêssego `#F3D0B8`, texto `#17151C`, iguais nos dois temas; exceção consciente à regra das seis cores, só para o papel dos recados.
- Excluir sem confirmação, com "Recado excluído." e Desfazer por 8 s.
- Redimensionar puxando o canto inferior direito, só no desktop, de 10x8 a 28x24rem, sem passar da borda direita; no ⋯, Pequeno 11x11, Médio 14x14, Grande 20x18.
- Celular (até 767 px ou toque): grade de 2 colunas, recados quadrados, ordem pelo ⋯.
- Texto que não cabe é cortado na borda do papel (sem esmaecido nesta versão).
- `Aprovação visual: não` e sem screenshots (o card não pede).

## Decisões tomadas sem consulta

- Posição e tamanho em **rem** (`Float`): não dependem da largura da tela nem do zoom (o rem acompanha a fonte, então o texto cabe igual); em px o papel encolheria com o zoom, em % ele mudaria de forma a cada largura. Lembrete: a raiz tem `font-size: 80%`, 1rem = 12,8 px.
- Mural mais estreito que a posição salva: a tela desenha o recado encostado na borda direita (`x` exibido = mínimo entre o salvo e a largura do mural menos a largura do recado), sem gravar nada; o valor salvo só muda quando a pessoa mexe no recado.
- Desfazer = exclusão lógica (`deletedAt`) + `POST …/restore` em até 60 s, como nas tarefas (TESTE-10): o recado volta com o mesmo id, camada e ordem, sem recriar; adiar o `DELETE` no cliente perderia a exclusão se a aba fechasse nos 8 s, e recriar trocaria o id e a ordem. Excluído há mais de 60 s sai de vez na escrita seguinte (nada guardado para sempre).
- Camada e ordem são do servidor: o cliente nunca manda `z` nem `position` no `PATCH`; mexer na geometria ou `front: true` sobe o `z`, e a ordem da grade muda só pela rota `move`.
- Excluir não renumera `position`; restaurar devolve a posição antiga (empate desfeito pelo `id`). Mover renumera os ativos.
- Limites de `x` (0 a 100) e `y` (0 a 1000) em rem: o mural cabe em 94rem de largura e cresce para baixo; o limite só barra lixo.
- Rotação de ±2° não é gravada: a tela a calcula do `id` (spec 02), então não precisa de coluna.
- Trava consultiva própria do mural (chave diferente da do Kanban), para as escritas do mural não esperarem as do quadro.
- Recado novo só chega à API com texto: o rascunho vazio fica na tela (spec 03), por isso o texto é obrigatório também no `POST`.
- O teste da migração do Kanban (`migracoes.e2e-spec.ts`, CA-12) passa a aplicar também as migrações posteriores antes do `migrate diff`, como já faz o da `unaccent`; sem isso ele quebra com qualquer migração nova. A expectativa dele não muda.
- `front: true` ou mudança de geometria num recado que já está acima de todos mantém o `z` (não cresce a cada arrasto); o "maior `z`" conta também os excluídos, para o restaurado não empatar com um novo.
- Criar renumera as posições dos ativos para 0..n (o novo no índice pedido), como o `move`; `position` acima do total dá 400 com a mensagem de posição.
- Corpo do `POST` que não é objeto, ou sem campo identificável no erro, responde com a mensagem geral do `PATCH` (`NOTE_FIELD_MESSAGES` mapeia o resto).
- O `restore` devolve o erro da transação como valor e lança depois, para a purga dentro dela não ser desfeita (o `todos.service` não usa transação).
- Ajuste "pode criar vazio": o esquema do texto perdeu o mínimo de 1 (segue aparado, até 280, sem NUL e obrigatório no criar) e a mensagem virou "text é obrigatório e deve ter até 280 caracteres"; os testes do CA-3 (`note.test.ts` e `notes.e2e-spec.ts`) foram reescritos, não apagados: o de recusa perdeu "" e "   " e um novo prova que eles criam e atualizam gravando "" (o teste do esquema "texto aparado de 1 a 280" passou a "de até 280": o `evidencias.md` precisa do nome novo).
