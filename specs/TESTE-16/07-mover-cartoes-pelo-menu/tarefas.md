## Mapa
- Tocar: `apps/web/src/domains/kanban/dados/{kanban-api,use-board}.ts`, `dados/write-queue.ts` (novo, + `write-queue.test.ts`), `cartao/card-item.tsx` e `cartao/card-menu.tsx` (novo), `quadro/lane.tsx`, `kanban.css`, `domains/kanban/tests/mover-cartao-menu.test.tsx`, `apps/e2e/tests/jornada-kanban.spec.ts`, `DESIGN.md`.
- Exemplo: `components/menu-button.tsx` e `domains/todos/tests/menus.test.tsx`; `domains/todos/dados/use-todo-actions.ts` e `todos-cache.ts` (otimista, reconciliar); `domains/todos/tests/todos-race.test.tsx` (respostas fora de ordem); `domains/todos/aviso/` (região `role="status"`).
- Testes atuais: `domains/kanban/tests/*` das specs 05 e 06 (o ⋯ do cartão novo muda a ordem do Tab: se algum teste conta paradas de Tab no quadro, ajuste só isso e registre).
- Focados: `pnpm --filter @lista-tarefas/web test`; `WEB_PORT=3100 API_PORT=3101 pnpm test:acceptance:e2e`.

## 1. Fila de escritas

- [x] 1.1 `dados/write-queue.ts`: `enqueue(tarefa)` executa em série, ignora a resposta de escrita velha ao reconciliar, e isola a falha
- [x] 1.2 Teste do CA-6 (unitário): `write-queue.test.ts`, respostas atrasadas e fora de ordem: ordem de execução = ordem de chegada; o resultado final é o do último — falhou sem a mudança
- [x] 1.3 Teste do CA-7 (unitário): primeira escrita falha, segunda (outro cartão) passa: só a primeira reverte — falhou sem a mudança

## 2. Movimento

- [x] 2.1 `moveCard(cardId, laneId, position)` em `kanban-api.ts` e `use-board.ts` (otimista pela fila); função pura que reordena o quadro (testada junto)
- [x] 2.2 `card-menu.tsx`: `MenuButton` com os itens; `card-item.tsx` com os dois botões irmãos; `role="status"` com o aviso; foco no ⋯ depois de mover
- [x] 2.3 Teste do CA-1: componente, "Mover para Feito": cartão no fim de Feito na hora, contagens, `POST` com `laneId` e `position` = quantidade — falhou sem a mudança (sem o otimista e com position errada)
- [x] 2.4 Teste do CA-2: componente, Subir e Descer (meio, primeiro, último): ordem, `position` enviada, `disabled` nas pontas — falhou sem a mudança, em subir e em descer
- [x] 2.5 Teste do CA-3: componente, a raia atual não aparece e, com uma raia só, não há "Mover para" — falhou sem a mudança
- [x] 2.6 Teste do CA-4: componente, o foco está no ⋯ do cartão movido e o `role="status"` diz o destino — falhou sem a mudança
- [x] 2.7 Teste do CA-5: componente, 400, 404 e rede: o cartão volta, `role="alert"` aparece, e no 404 o quadro é buscado de novo — falhou sem a mudança (sem reverter e sem o alerta: os três erros; sem o refetch: só o 404)
- [x] 2.8 Teste do CA-6 (componente, dois movimentos do mesmo cartão com respostas invertidas): requisições na ordem, estado final do último — falhou sem a mudança

## 3. Jornada

- [x] 3.1 Teste do CA-1, CA-2 e CA-8 (e2e): em `jornada-kanban.spec.ts`, passo "move o cartão para Fazendo só pelo teclado" e "sobe e desce o cartão", com recarga conferindo a ordem; Esc fecha o menu e o foco volta ao ⋯ — falhou sem a mudança
- [x] 3.2 `DESIGN.md`: regra do menu do cartão (sempre à vista, itens desabilitados nas pontas, aviso só para leitor de tela) com o motivo

## Notas da implementação
- Não vi falhar: a conferência de que `Descer` fica habilitado no meio da raia (CA-2) e o texto "para baixo" do aviso no CA-6 só foram exercitados com a mudança.
- O teste e2e (3.1) falhou com o menu removido do cartão (o ⋯ não existe); não vi cada passo falhar separadamente.
- `MenuButton` ganhou `children` como função `(close)`, para o item fechar o painel e devolver o foco ao ⋯ (Subir/Descer não remontam o cartão).
- `quadro-estados.test.tsx` CA-1: leitura do título pelo `.kanban-card-title` em vez do `textContent` do `li`, porque o `li` ganhou o botão ⋯ (só o preparo; expectativa igual).

## 4. Ajuste: reversão da fila e menu cortado
- [x] 4.1 Teste do CA-9 (componente): 1º movimento do cartão falha com 500, 2º passa; a tela termina igual ao servidor — falhou sem a mudança
- [x] 4.2 Corrigir `use-card-move.ts`: não reverter para o "antes" quando houver movimento posterior do mesmo cartão na fila; em qualquer falha marcar `needsRefetch` e buscar o quadro quando a fila esvaziar; os testes antigos da fila e da reversão passam sem mudar expectativa
- [x] 4.3 Teste e2e do CA-10 a 1280 e a 375 px: abrir o menu do último cartão da última raia (e o da raia) e conferir que o último item está inteiro dentro da janela — falhou sem a mudança (`layout-kanban-menus.spec.ts`; o do cartão falhou antes do `floating`, o da raia falhou ao tirar o `floating` com o `padding-bottom: 14rem` já removido)
- [x] 4.4 Corrigir o corte: o painel do menu sai da caixa do quadro (popover/`position: fixed` ancorado no botão) sem mudar o menu da lista de tarefas além do necessário; a agenda não pode mudar (testes de menu da agenda sem mudar expectativa; se o `MenuButton` compartilhado mudar, medir o menu da agenda contra a base 51296c6 em 1280 e 375 px e registrar em "## Comparação com a base")
- [x] 4.5 Atualizar `DESIGN.md` (menu do cartão/raia) e `specs/aprendizados.md` (dívida do use-card-move resolvida); rodar só os testes ligados; NÃO rodar a suíte inteira nem mexer no pr.md

### Notas do ajuste
- 4.2: em qualquer falha `needsRefetch` é marcado (decisão do desenvolvedor, 2026-12-12). Por isso o CA-5 deste menu e o CA-8 do arrasto (spec 09) passaram a esperar a busca de novo do quadro em 400, 404 e rede (antes: só o 404); cada um falha se o refetch some (visto: 6 falhas). A reversão exata sem movimento posterior continua.
- `MenuButton` ganhou `floating` (painel `position: fixed` ancorado no botão, abre para cima se faltar espaço, reposiciona em rolagem/resize); só o menu do cartão e o da raia o usam. Removido o `padding-bottom: 14rem` do quadro com o menu da raia aberto (era remendo do corte).
- Não vi falhar: a reversão normal (sem movimento posterior) segue coberta pelos testes antigos, não por teste novo.

## 5. Ajuste: itens desabilitados dos menus com cor e cursor de desabilitado
- [x] 5.1 Teste do CA-11 (e2e, mede `getComputedStyle`): no menu do cartão, "Subir" do primeiro e "Descer" do último com cor diferente do ativo, `cursor: not-allowed` e contraste >= 3:1 sobre o painel; falhou sem a mudança
- [x] 5.2 O mesmo teste para o menu da raia: "Mover para a esquerda" na primeira, "Mover para a direita" na última e "Apagar raia" na única raia — falhou sem a mudança
- [x] 5.3 Em `kanban.css`, regra `:disabled` para `.kanban-menu-item` (texto `var(--color-muted)`, `cursor: not-allowed`, só tokens), igual ao estado desabilitado do resto da UI; sem mexer em `todos.css`
- [x] 5.4 Atualizar o `DESIGN.md` (seção Quadro Kanban: estado desabilitado dos itens do menu); rodar lint, tipos, Vitest do web (`css.test.ts` incluso) e e2e do quadro (`WEB_PORT=3100 API_PORT=3101`, `TURBO_FORCE=true`)

## 6. Ajuste: correção de teste dependente da data (já existia no 51296c6)
- [x] 6.1 Reproduzir: com o relógio fixo num domingo (2026-12-13) o CA-6 "escolher outro dia no campo…" de `agenda-consulta.test.tsx` falha como hoje (esperava 1 chamada, recebeu 2); ver o erro
- [x] 6.2 Fixar o relógio numa quarta-feira (`vi.useFakeTimers({ toFake: ['Date'] })` + `vi.setSystemTime(new Date('2026-12-09T12:00:00'))`, `vi.useRealTimers()` no fim/afterEach, sem quebrar os timers reais do Testing Library); ver passar na quarta e, com a data trocada para o domingo, falhar de novo; só o teste muda, a agenda não — falhou sem a mudança
- [x] 6.3 Listar (sem mexer se passarem) os outros testes da agenda que calculam "hoje"/"amanhã" pela data real sem relógio fixo, e rodar o Vitest do web inteiro em ao menos dois relógios (domingo e quarta) para dizer quais dependem do dia
- [x] 6.4 Rodar o Vitest do web inteiro, lint e tipos

## Comparação com a base
- Base: 51296c6; larguras: 375 e 1280; estados: menu "Mês e ano" e menu "Filtros" abertos na agenda, mesma API simulada (`GET /api/*` vazio).
- Diferenças de tamanho ou posição: nenhuma (painel e filhos, posição relativa ao botão, tamanho; 9 e 10 elementos por estado). A posição absoluta do botão "Filtros" a 375 px difere 7,3 px na barra por causa da barra do topo (spec 06), não do menu.
- Diferenças de estilo: nenhuma (posição, fundo, borda, raio, sombra, z-index, padding). Controle: injetar `.menu-panel{padding:20px}` na versão atual fez a medição acusar 34 diferenças.
- CSS gerado: não se aplica (`menu-button.css` não mudou neste ajuste; o `floating` só liga estilo inline, e a agenda não o usa).
- Worktree temporário e os dois servidores (portas 3210 e 3211) removidos.
