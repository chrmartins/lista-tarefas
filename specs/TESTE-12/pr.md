## Commit

```
refactor(web): quebra o painel de tarefas e troca os controles por componentes de base (TESTE-12)

- Painel e detalhes quebrados em componentes: todos-panel.tsx de 988 para
  295 linhas e todo-details.tsx de 263 para 64; barra, busca, navegação,
  formulário, aviso, linha, ficha de arrasto, mês, semana e ilustração em
  arquivos próprios; módulos puros e hooks (aviso, animações, edição) fora
  do JSX. Sem mudar comportamento nem teste antigo
- Controles de base em components/ui: Button (variantes add, filter, ghost,
  destructive e icon), Input, Select e Checkbox nativos, Textarea e Alert
  (aviso de status, erro em alert, confirmação inline em alertdialog);
  MenuButton mantido; sem Radix nos componentes novos
- Layout dos formulários: Título e Data da edição com flex-none; Data e
  Importância da nova tarefa com w-auto, na mesma linha; confirmações de
  exclusão e de descarte com cantos retos; layout-formularios.spec.ts
  (1280 e 375 px)
- Arrasto preservado: use-todo-drag.ts sem mudança; data-draggable,
  data-dragging e data-drop-* nos mesmos lugares; CSS do arrasto intacto
- globals.css de 2417 para 2335 linhas (fato, não critério): saiu só a
  declaração igual à da utilidade do componente. Aparência comparada com a
  base f5d189e em 11 estados, 1280 e 375 px; as diferenças que sobraram
  estão em specs/TESTE-12/03-limpar-css/evidencias.md. --color-ui-danger
  no @theme para o hover do Excluir
- Testes novos só para o que é novo: estrutura.test.ts (tamanho e imports),
  componentes-ui.test.tsx (CA-3 a CA-8), css.test.ts (CA-3 e CA-4)
- DESIGN.md: seção "Componentes de base"; web-next: regra do Input em flex
- Specs e evidências em specs/TESTE-12/

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## PR

Refatora o painel de tarefas em componentes, troca os controles por componentes de base e limpa o CSS (TESTE-12)

Card: TESTE-12. Base: `f5d189e`. Branch `release/TESTE-12`. Specs: `01-quebrar-componentes`, `02-shadcn-ui` e `03-limpar-css` (aprovadas pelo revisor; 02 e 03 com ajuste depois da entrega). Refatoração: o comportamento não muda, e a suíte antiga passa sem alterar as expectativas.

### O que muda

- **Quebra (01):** `todos-panel.tsx` (988 linhas, agora 295) e `todo-details.tsx` (263, agora 64) viram componentes menores. As funções puras e os hooks saem do JSX. `use-todo-drag.ts` não muda.
- **Componentes de base (02):** `Button`, `Input`, `Select`, `Checkbox`, `Textarea` e `Alert` em `apps/web/src/components/ui/`. Select e Checkbox seguem nativos. A confirmação de exclusão continua inline, agora um `Alert` com `role="alertdialog"`. O menu continua o `MenuButton`.
- **Layout dos formulários (02, ajuste):** Título e Data da edição com `flex-none` (sem isso, o campo esticava na vertical, com ~154 px); Data e Importância da nova tarefa com `w-auto` (sem isso, empilhavam). Confirmações de exclusão e de descarte com cantos retos. Teste novo `layout-formularios.spec.ts` em 1280 e 375 px.
- **CSS (03):** `globals.css` de 2417 para 2335 linhas (fato, não critério). Saiu só a declaração que a utilidade do componente já aplica com o mesmo valor. O bloco do arrasto ficou como estava. Novo token `--color-ui-danger` para o hover do Excluir.
- **Documentação:** `DESIGN.md` ganhou a seção "Componentes de base"; `web-next` ganhou a regra do `Input` dentro de container flex.

Fora do escopo: os botões de domínio (dia da faixa, dia do mês, resultado da busca), o `use-todo-drag.ts` e qualquer mudança de API ou de banco. Sem migração.

### Evidências

| Critério | Tipo | Teste |
|---|---|---|
| 01 CA-1 | componente | suíte antiga do web, sem mudança (`agenda-remanejar.test.tsx` e os demais `*.test.tsx`) |
| 01 CA-2 | e2e | suíte antiga, sem mudança (`acessibilidade`, `jornada-tarefas`, `jornada-agenda`, `pagina-inicial`) |
| 01 CA-3 | unitário | `apps/web/src/features/todos/estrutura.test.ts` › "CA-3: o painel e os detalhes são orquestradores pequenos e os demais arquivos ficam em até 250 linhas" |
| 01 CA-4 | unitário | `apps/web/src/features/todos/estrutura.test.ts` › "CA-4: nenhum componente ou hook importa o painel, e a ficha usa o que o hook de arrasto exporta" |
| 02 CA-1 | componente | `apps/web/src/features/todos/menus.test.tsx` › "Filtros e mês/ano ficam fechados em menus e abrem logo abaixo do botão"; e a suíte antiga |
| 02 CA-2 | e2e | `apps/e2e/tests/acessibilidade.spec.ts` › "CA-11: mantém contraste AA…", "CA-12: opera formulário, filtros e conclusão por teclado…"; `jornada-agenda.spec.ts`; `pagina-inicial.spec.ts` |
| 02 CA-3 | componente | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-3: os botões de ação vêm do Button e mantêm nome acessível e aria-*" e "CA-3: Limpar busca e Desfazer também vêm do Button" |
| 02 CA-4 | componente | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-4: os campos vêm de Input, Select e Textarea nativos…" |
| 02 CA-5 | componente | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-5: a caixa da tarefa é um input checkbox nativo…" |
| 02 CA-6 | componente | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-6: o aviso de exclusão é status, o erro é alert…" |
| 02 CA-7 | componente | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-7: os gatilhos dos menus são Button…"; `menus.test.tsx` › "Esc fecha o menu e devolve o foco ao botão; clicar fora também fecha" |
| 02 CA-8 | componente e e2e | `apps/web/src/features/todos/componentes-ui.test.tsx` › "CA-8: apertar e mover o ponteiro sobre o seletor de importância não abre a ficha nem remaneja"; `agenda-remanejar.test.tsx`; `jornada-agenda.spec.ts` › "no Dia, arrasta uma tarefa até outro dia da faixa…" |
| 02 CA-10 | e2e | `apps/e2e/tests/layout-formularios.spec.ts` › "CA-10: campos do formulário e da edição mantêm o layout em ${largura} px" (1280 e 375 px) |
| 02 CA-9 | visual | localhost (ver abaixo) |
| 03 CA-1 | componente | suíte antiga, sem mudança (`menus.test.tsx`, `agenda-remanejar.test.tsx`) |
| 03 CA-2 | e2e | `apps/e2e/tests/acessibilidade.spec.ts` › "CA-10: elimina movimento sob preferência reduzida…"; `jornada-tarefas.spec.ts`; `jornada-agenda.spec.ts`; `pagina-inicial.spec.ts` |
| 03 CA-3 | unitário | `apps/web/src/app/css.test.ts` › "CA-3: não guarda seletor removido e mantém todo o CSS do arrasto citado no código" |
| 03 CA-4 | unitário | `apps/web/src/app/css.test.ts` › "CA-4: não tem mais hex soltos que a base e nenhum font-weight acima de 600" |
| 03 CA-5 | visual | localhost (ver abaixo) |

### Conferir no localhost (visual, não há teste)

Aprovação visual: não foi pedida. Os critérios abaixo ficam com você. Rode `pnpm dev` e abra `http://localhost:3000`.

- **02 CA-9:** Dia, Semana e Mês; menus "Mês e ano" e "Filtros" abertos; Detalhes aberto; confirmação de exclusão e de descarte com a linha de cima reta (cantos retos); aviso "Tarefa excluída." com Desfazer. Os botões fantasma devem ficar sem borda, com raio de 6 px, foco de contorno caramelo e `:active` com leve encolhimento.
- **02, layout (o e2e já prova a medida; confira o aspecto):** na edição, Título e Data com altura normal; no formulário de nova tarefa, Data e Importância na mesma linha.
- **03 CA-5:** comparar com a base nos mesmos pontos (menus, Detalhes aberto, edição, confirmação, aviso, busca), com mouse e na largura de celular. A comparação com `f5d189e` (11 estados, 1280 e 375 px) mostrou estrutura idêntica e nenhuma caixa mudada. Diferenças de estilo que sobraram, todas deliberadas (detalhes em `specs/TESTE-12/03-limpar-css/evidencias.md`):
  - Todo `Button` vira `display` flex com centralização; a caixa não muda. `Salvar` ganha `gap` de 5,12 px.
  - `Button` ghost e destructive: `font-weight` de 400 para 600 em "Limpar busca" e na lixeira; "Hoje" passa de `cursor` default para pointer.
  - `Input` e `Select`: busca com `flex-grow` 1 e `flex-basis` 153,6 px; `Select` da linha com `min-height` 0; Título e Data da edição com `flex-shrink` 0. Nenhuma largura ou altura mudou.
  - Glifos « e » passam de 15 para 20 px de altura, dentro de botões do mesmo tamanho.
  - Hover do Excluir usa o token `--color-ui-danger` (mesmo valor de `--color-danger`).
- O aviso "Tarefa excluída." e o erro de salvar da edição (`Alert as="p"`) têm raio de 6 px no estilo, mas sem borda nem fundo: nada muda na tela.

Jornada para ver funcionando: `pnpm db:up` e depois `pnpm test:qa` (agenda em câmera lenta, com o navegador aberto). Telas em `specs/TESTE-12/telas/`: não geradas, porque o desenvolvedor não pediu.

### Decisões

Do desenvolvedor:
- Refatoração em três specs, sem mudar comportamento; a suíte atual passa sem mudar o que ela espera.
- Limites de tamanho: 300 linhas no painel, 150 nos detalhes, 250 nos demais arquivos (aceitos).
- Sem Radix nos componentes novos, sem dependência nova. Select e Checkbox nativos; confirmação inline com `Alert`; `MenuButton` mantido; botões de domínio não trocados.
- Teste novo em CA-8 para o seletor de importância (o arrasto sobre o seletor não abre a ficha nem remaneja), porque `agenda-remanejar.test.tsx` só cobria o checkbox.
- Arrasto: a ficha e o `use-todo-drag.ts` não mudam, e o CSS do arrasto fica como estava. `isDragBlockedTarget` cobre `input, select, textarea, a, .todo-details, .todo-row-confirm`; o checkbox e o seletor da linha não iniciam arrasto.
- Ajuste da spec 02 (depois da entrega): `flex-none` em Título e Data da edição, `w-auto` em Data e Importância da nova tarefa, `rounded-none` nas confirmações, e o teste de layout em 1280 e 375 px (CA-10).
- Ajuste da spec 03 (depois da entrega): a conferência de número de linhas saiu do `css.test.ts`; a redução de 2.417 para 2.335 linhas ficou só como fato. A aparência foi comparada com a base `f5d189e`, não com o estado intermediário.

Tomadas sem consulta:
- Cantos do aviso "Tarefa excluída." e do erro de salvar mantidos como estão: sem borda nem fundo, o raio não aparece.
- `Select` e `Checkbox` do shadcn são Radix: trocariam o `<select>` e o `<input>` nativos por `role="combobox"` e `<button role="checkbox">`, o que quebraria cerca de 87 usos nos testes. Ficaram nativos.
- `Button` mantém o `Slot` do `@radix-ui/react-slot` que já vinha da base, usado só pela prop `asChild` (que nenhum componente usa). Por isso "sem Radix" vale para os componentes novos, não para o `Button`.
- Foco de contorno de 2 px caramelo, do `DESIGN.md`, em vez do `ring` do shadcn. Hover só com ponteiro fino.
- `.todo-details-button` mantém `min-width/min-height: 24px` no `globals.css`, porque a regra vem depois do bloco de toque e o vence (tirá-la mudaria o botão no toque). Veja a dívida abaixo.
- Só remoção de declaração com valor igual ao da utilidade; na dúvida, a regra ficou.

### Dívidas encontradas (sugestões de card)

- `apps/web/src/app/globals.css`: o bloco `@media (pointer: coarse)` pede 32 px para `.todo-details-button` (linhas 1192 a 1195), mas a regra base com 24 px vem depois (linhas 1221 a 1225) e vence. No toque o botão fica com 24 px, abaixo do que `DESIGN.md` promete. Já existia na base.
- `apps/web/src/features/todos/agenda-criacao.test.tsx` (linhas 13, 79 e 96) e `agenda-semana.test.tsx` (linha 151): 4 avisos `no-base-to-string` do oxlint (confirmados com `pnpm lint`). Já existiam na base e os arquivos não mudaram neste card. Corrigir tipando o mock de `fetch` ou usando `String(...)` explícito.
- `apps/web/src/components/ui/button.tsx`: importa `@radix-ui/react-slot` só para `asChild`, que nenhum componente usa. Já existia na base. Remover a dependência ou usar o `asChild` de fato.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
