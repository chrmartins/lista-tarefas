---
name: acessibilidade
description: Ensina a checar contraste, foco e estados marcados da interface web deste monorepo, e a medi-los em teste sem prender cores exatas. Use ao criar ou alterar cores, bordas, controles, estados selecionados ou marcados, e ao escrever testes de acessibilidade.
---

# Acessibilidade visual

1. Limites WCAG AA: texto normal 4,5:1; texto de 24 px ou mais, 3:1; borda de controle, ícone funcional e anel de foco, 3:1. O teste de contraste do navegador segue esses limites (`apps/e2e/tests/acessibilidade.spec.ts`, CA-11).
2. Meça a razão de contraste, a ordem de foco e o uso por teclado. Não compare cor exata (`rgb(...)`) em teste: a paleta muda, e a cor exata é conferida na aprovação visual.
3. Meça o texto contra o fundo sólido em que ele está: suba pelos pais ignorando fundos transparentes, como o helper `solidBackground` do teste de CA-11.
4. Meça a borda de um controle contra o elemento vizinho (no checkbox da tarefa, a própria linha `li`), não contra o preenchimento do próprio controle.
5. Checkbox marcado pode ter borda e preenchimento da mesma cor: meça a borda contra a tarefa adjacente e o símbolo de check contra o preenchimento.
6. Estado selecionado não pode depender só da cor. Use uma marca decorativa com `aria-hidden="true"` (ex.: o check do filtro selecionado, ver `web-next`), que não muda o nome acessível.
7. Conteúdo decorativo `aria-hidden` entra em `textContent`. Ao ler o título de uma tarefa pelo texto no navegador, filtre os nós de texto diretos (como o teste de largura do título faz).
8. Foco visível usa o token `--color-focus` (`apps/web/src/app/globals.css`), com contraste de 3:1 sobre o fundo onde o controle está.
9. Movimento reduzido e animações são tratados em `web-next`. O teste de componente confere a classe ou o atributo que dispara o efeito; o movimento em si vai à aprovação visual.
10. Mensagens de erro e alertas precisam de texto visível e de `role="alert"` (ou `alertdialog` para confirmações); procure-as pelo texto, não só pelo papel.
11. Cor feita com `color-mix(in srgb, …)` sai no `getComputedStyle` como `color(srgb r g b)`, com canais de 0 a 1, não `rgb()` de 0 a 255. Antes de calcular a razão, multiplique os três canais por 255 (ver `apps/e2e/tests/acessibilidade-mural.spec.ts`); sem isso a razão sai absurda.

## Referências

- Contraste, foco e teclado no navegador: `apps/e2e/tests/acessibilidade.spec.ts`
- Tokens de cor e foco: `apps/web/src/app/globals.css`
- Marcas decorativas e estados de filtro: `apps/web/src/domains/todos/todos-panel.tsx`

## Evite

- Cor como única forma de indicar seleção, erro ou conclusão.
- Medir contraste sobre um fundo que não é o real do elemento (cartão, painel ou linha).
- Usar `aria-hidden` em conteúdo que carrega informação, como texto de estado.
- Prender em teste um valor de cor da paleta atual.
