## Mapa
- Tocar: `domains/mural/recado/{use-note-drag.ts,note-resize.tsx,use-note-resize.ts,note-menu.tsx,note-card.tsx}`, `domains/mural/dados/use-note-actions.ts` (mover, redimensionar, frente), `domains/mural/lib/geometria.ts` (limites de arrasto e de tamanho), `mural.css` (`data-dragging`, `data-resizing`, `.note-resize`), `lib/use-media-query.ts` (novo, + teste), `apps/e2e/tests/jornada-mural.spec.ts`, `acessibilidade-mural.spec.ts`, `DESIGN.md`.
- Exemplo: `domains/kanban/arrastar/use-card-drag.ts` (limiar, Esc, `pointercancel`, clique residual, alvos bloqueados), `domains/kanban/tests/{arrasto-api.ts,arrasto-mouse.test.tsx}` (espião de `getBoundingClientRect` no jsdom), `lib/drag.ts`, protótipo `mural.html` (`clampSize`, `applySize`, ouvintes de `pointerdown`/`pointermove` da alça).
- Testes atuais: `domains/mural/tests/*` da 02 e da 03 (o menu ganha dois itens antes de "Mudar cor": ajustar a ordem esperada no teste do CA-7 da 03, registrando), `lib/drag.test.ts`.
- Correção do mapa: os estilos de gesto ficaram em `mural-gestos.css` e a ponte com o fluxo em `quadro/use-note-gestures.ts` (limite de 250 linhas por arquivo); as medidas em `lib/medidas.ts`; os testes em `tests/{mural-arrastar,mural-redimensionar,mural-gestos-erros}.test.tsx` com `tests/gestos-api.ts`.
- Focados: `pnpm --filter @lista-tarefas/web test`; `POSTGRES_PORT=5433 pnpm test:e2e jornada-mural acessibilidade-mural`.

## 1. Geometria

- [x] 1.1 `geometria.ts`: `clampPosition` (bordas esquerda, de cima e direita) e `clampSize` (10x8 a 28x24, borda direita), `applyPreset` (recuo do `x`)
- [x] 1.2 Teste do CA-3, CA-4 e CA-7 (unitário): posição presa nas três bordas e livre para baixo; tamanho nos limites e na borda direita; "Grande" num recado no canto recua o `x` — falhou sem a mudança

## 2. Arrastar

- [x] 2.1 `lib/use-media-query.ts` (+ teste com `matchMedia` falso); `use-note-drag.ts`; estilos de `data-dragging`
- [x] 2.2 Teste do CA-1 (componente, `tests/mural-arrastar.test.tsx`): mouse a 20 px move o recado, `data-dragging` durante, `PATCH { x, y }` em rem ao soltar, `z-index` acima dos outros — falhou sem a mudança
- [x] 2.3 Teste do CA-2: 6 px abre a edição sem `fetch`; arrasto seguido de clique não abre a edição — falhou sem a mudança
- [x] 2.4 Teste do CA-3: ponteiro além das bordas para o recado na borda; abaixo do fim aumenta a altura do mural; Esc devolve o recado sem `fetch`; toque não inicia arrasto — falhou sem a mudança

## 3. Redimensionar e menu

- [x] 3.1 `note-resize.tsx` e `use-note-resize.ts` (ponteiro e setas, `aria-live`); itens "Mover para frente" e "Tamanho" no `note-menu.tsx`
- [x] 3.2 Teste do CA-4 (componente, `tests/mural-redimensionar.test.tsx`): puxar a alça muda largura e altura dentro dos limites e da borda, não muda `x`/`y`, não abre a edição, `PATCH { width, height }` — falhou sem a mudança
- [x] 3.3 Teste do CA-5: setas ±1rem, Shift ±4rem, para nos limites, anúncio "Recado com 16 por 12", `PATCH` por tecla — falhou sem a mudança
- [x] 3.4 Teste do CA-6 (componente): "Mover para frente" sobe o `z-index`, `PATCH { front: true }`, foco no ⋯, anúncio — falhou sem a mudança
- [x] 3.5 Teste do CA-7 (componente): o tamanho atual pressionado; escolher "Grande" aplica 20x18, `PATCH`, foco no ⋯, anúncio "Recado grande, com 20 por 18" — falhou sem a mudança
- [x] 3.6 Teste do CA-8 (componente): 400, 500 e rede ao arrastar, redimensionar e "Mover para frente" devolvem posição, tamanho e camada e mostram o alerta — falhou sem a mudança

## 4. No navegador

- [x] 4.1 Jornada e2e (estende "Jornada: mural", 1280 px): arrasta um recado com o mouse por cima de outro, recarrega, ele continua no lugar e é o elemento no ponto da sobreposição (`elementFromPoint`); puxa a alça, recarrega e o tamanho continua; muda o tamanho pelas setas na alça e por "Tamanho" no ⋯ (CA-1, CA-4, CA-5, CA-7)
- [x] 4.2 Teste do CA-9 (e2e, `acessibilidade-mural.spec.ts`): razão das riscas da alça contra o papel em cada cor, nos dois temas — falhou sem a mudança
- [x] 4.3 `DESIGN.md`: arrasto livre, alça e camada no Mural
