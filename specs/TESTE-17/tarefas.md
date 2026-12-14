## Mapa
- Tocar: `apps/web/src/components/ui/dialog.tsx` (variante), `apps/web/src/app/globals.css` (`.ui-dialog` cheio, trava de rolagem), `apps/web/src/domains/kanban/cartao/card-dialog.tsx` (layout, foco, Ctrl/Cmd+Enter, nome da raia), `card-prompts.tsx` se o layout pedir, `domains/kanban/kanban.css` (topo, miolo, rodapé; hoje 448 linhas, o CSS do domínio não tem limite no `estrutura.test.ts`, mas `.tsx` tem 250), `DESIGN.md` ("Quadro Kanban").
- Nome da raia do cartão existente: ver como `card-item.tsx`/`use-card-flow.ts` chamam `CardDialog` (hoje só `lanes` para o novo); passar o nome da raia.
- Exemplo: o próprio `CardDialog` e `.kanban-dialog-*` em `kanban.css`; `Dialog` já tem `onKeyDown`/Esc.
- Testes atuais: `domains/kanban/tests/cartoes-dialogo.test.tsx` (CA-1, CA-6 esperam o foco no título do existente: muda; CA-7 usa o botão "Excluir": vira "Excluir cartão"), `cartoes-erros.test.tsx` (linhas 50-51, "Excluir"), `apps/e2e/tests/jornada-kanban.spec.ts` (passos que clicam "Excluir", linhas ~115 e ~366), `acessibilidade.spec.ts` (~786, Tab no diálogo), `domains/estrutura.test.ts`.
- Focados: `pnpm --filter @lista-tarefas/web exec vitest run src/domains/kanban src/domains/estrutura.test.ts`; jornada: `WEB_PORT=3100 API_PORT=3101 pnpm test:e2e jornada-kanban`.

## 1. Variante cheia do Dialog

- [x] 1.1 `Dialog` ganha a prop `variant?: 'default' | 'fullscreen'` (classe `ui-dialog-fullscreen`); sem ela nada muda
- [x] 1.2 CSS: margem de 24 px no desktop e tela inteira até 767 px (`.ui-dialog-fullscreen`), corpo em coluna flex sem padding próprio; só tokens
- [x] 1.3 Trava de rolagem: com a variante montada, `body` com `overflow: hidden`; ao desmontar restaura o valor anterior
- [x] 1.4 Teste do CA-13: `Dialog` sem variante mantém a classe e o `body` rolável; confirmações e agenda não usam `fullscreen` — falhou sem a mudança
- [x] 1.5 Teste do CA-5 (parte): montar a variante põe `overflow: hidden` no `body` e desmontar restaura — falhou sem a mudança

## 2. Layout e comportamento do cartão

- [x] 2.1 `CardDialog` usa `variant="fullscreen"` e o layout topo / meio / rodapé; título grande (`h2`-like) no próprio Input, Fechar no topo, raia (campo "Raia" no novo, texto no existente com o nome vindo de quem chama)
- [x] 2.2 Descrição ocupa a altura do miolo, rola por dentro, `max-width: 46rem` centralizada; rodapé fixo com "Excluir cartão" (existente), "Salvar", "Cancelar"
- [x] 2.3 Botão Fechar passa pelo mesmo `requestClose` do Cancelar e do Esc; um clique na margem também
- [x] 2.4 Foco inicial: título no novo; descrição com o cursor no fim (`setSelectionRange`) no existente
- [x] 2.5 Ctrl/Cmd+Enter no `onKeyDown` do formulário chama `submit`; ignora com confirmação aberta; o envio duplo segue travado por `sent`
- [x] 2.6 Teste do CA-3: topo tem título, Fechar e raia (campo "Raia" no novo; nome em texto, sem campo, no existente) — falhou sem a mudança
- [x] 2.7 Teste do CA-7: foco no título (novo) e na descrição com `selectionStart` no fim (existente); ajustar os testes CA-1/CA-6 antigos só nesse ponto — falhou sem a mudança
- [x] 2.8 Teste do CA-8: rodapé do novo (Salvar, Cancelar) e do existente (+ "Excluir cartão"), confirmação "Excluir este cartão?" antes de apagar; trocar o nome nos testes antigos de exclusão — falhou sem a mudança
- [x] 2.9 Teste do CA-9: Esc, Cancelar, Fechar e clique no fundo fecham sem perguntar quando limpo e devolvem o foco ao que abriu — falhou sem a mudança
- [x] 2.10 Teste do CA-10: com texto digitado, cada caminho de fechar mostra "Descartar alterações?" e nada fecha; "Continuar editando" devolve o foco — falhou sem a mudança
- [x] 2.11 Teste do CA-11: Ctrl+Enter e Meta+Enter salvam um pedido só (repetido também); título vazio mostra o erro sem enviar; com a confirmação de exclusão aberta não salva — falhou sem a mudança
- [x] 2.12 Teste do CA-12: limites de 200 e 50.000 e a mensagem de título vazio inalterados (os testes antigos de CA-3 seguem passando) — falhou sem a mudança
- [x] 2.13 `kanban.css`: estilos do topo, miolo e rodapé em tokens; `.tsx` abaixo de 250 linhas (se passar, extrair o rodapé/topo para arquivo ao lado)

## 3. Jornada e documentação

- [x] 3.1 Jornada e2e (estender `jornada-kanban.spec.ts`; CA-1, CA-2, CA-4, CA-5, CA-6, CA-14): com um cartão de descrição longa, a 1280 px o diálogo mede a janela menos 24 px por lado; topo e rodapé dentro da janela depois de rolar a descrição; a página não rola (`scrollY` igual após `mouse.wheel`); a 375 px ocupa 375 x altura inteira; a 1920 px a caixa do texto usa a largura toda do diálogo (menos o recuo do miolo) e fica centralizada; Tab e Shift+Tab não saem do diálogo. Dados únicos por execução, sem medir cor
- [x] 3.2 Ajustar nos e2e existentes os cliques em "Excluir" do rodapé para "Excluir cartão" e a ordem do Tab no teste de `acessibilidade.spec.ts` (~786), se mudar
- [x] 3.3 `DESIGN.md`, "Quadro Kanban": reescrever a regra do diálogo do cartão (tela quase cheia, margens, três faixas, largura de leitura, trava de rolagem, foco inicial) com o porquê e `<!-- TESTE-17 -->`
- [x] 3.4 Rodar os testes focados do Mapa e a jornada

## Mudanças em testes antigos (registro, do card)
- "Excluir" vira "Excluir cartão" no rodapé: `cartoes-dialogo.test.tsx` (CA-7 antigo), `cartoes-erros.test.tsx` (linhas ~50-51) e `jornada-kanban.spec.ts` (passos ~115 e ~366); muda só o nome do botão.
- Foco do cartão existente vai para a descrição: `cartoes-dialogo.test.tsx` (CA-1 e CA-6 antigos) mudam só essa expectativa.
- Registrar também em `Decisões tomadas sem consulta` se mexer em mais algo (ex.: Tab do `acessibilidade.spec.ts` ~786).

## 4. Ajuste: visual aprovado, com ajustes feitos a pedido do desenvolvedor (sessão paralela, já no código)
- [x] 4.1 Barra lateral com o fundo da página e linha fina `--color-separator` entre cabeçalho, barra e conteúdo
- [x] 4.2 Cabeçalho das raias numa faixa escura nos dois temas (`--color-lane-header`, texto `--color-lane-header-ink`)
- [x] 4.3 Diálogo do cartão redesenhado no padrão dos apps de quadro: sem borda nem linha, barra e rodapé em `--color-surface-band`, miolo em `--color-surface`, título e descrição na largura toda e sem mudar de cor no foco, raia em pílula, dica do Ctrl/⌘+Enter
- [x] 4.4 Tema claro e escuro com menu Claro/Escuro/Sistema (`components/theme-menu.tsx`, `lib/theme.ts`, script sem flash no `<head>` via `components/inline-script.tsx`); Playwright com `colorScheme` dark por padrão e `tests/tema-claro.spec.ts`
- [x] 4.5 Paleta só com as seis cores puras (#17151C, #292531, #45404F, #716879, #AAA2B3, #E2DDE7), exceção: o vermelho do erro; texto secundário vira `--color-ink` sobre os hovers
- [x] 4.6 Sem bordas: campo de nova tarefa, seletor Dia/Semana/Mês e painel de edição da tarefa (campos em `--color-panel-field`); exceção consciente ao 3:1 de borda, registrada no `DESIGN.md` e ajustada no CA-11 de `acessibilidade.spec.ts`
- [x] 4.7 "API: ok" escondido visualmente (fica para leitor de tela); só aparece "API: indisponível"
- [x] 4.8 Teste de arrastar no celular (`layout-navegacao.spec.ts` CA-7) mira o meio de uma raia visível, não um x fixo
- [x] 4.9 CA-6 reescrito (descrição na largura toda do diálogo); o teste em `jornada-kanban.spec.ts` já foi trocado
