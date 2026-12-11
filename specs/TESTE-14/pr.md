## Commit
fix(web): alvos de toque conforme o DESIGN.md, sem Radix Slot e sem avisos de lint (TESTE-14)

No toque, Detalhes vai a 32 px e os botões do painel e das confirmações a 36 px; o mouse não muda.
Remove @radix-ui/react-slot e a prop asChild do Button, que nenhum componente usava.
Tipa os mocks de fetch dos testes de agenda: os 4 avisos no-base-to-string saem.

## PR
Alvos de toque conforme o DESIGN.md, Button sem Radix Slot e lint sem avisos (TESTE-14)

**O que muda**
- No toque (`pointer: coarse`), Detalhes vai a 32 px de altura; Editar, Salvar, Cancelar, Excluir, Cancelar da confirmação e os botões de Descartar alterações? vão a 36 px. Antes ficavam com 24 px, porque a regra base vencia a de toque.
- Mouse não muda: comparado com a base a 1280 px, sem diferença.
- `Button` deixa de importar `@radix-ui/react-slot`; continua sempre `<button>`, com `type="button"` por padrão.
- Os testes de agenda tipam o mock de `fetch`: `pnpm lint` termina com 0 avisos.

**Provas**
15 linhas de prova em `specs/TESTE-14/*/evidencias.md`; web 200, API 88 e e2e 25 passando. Não provado: o aviso de descarte foi medido só a 375 px no Dia; CA-5 não prova título sem corte além da base (só a comparação); Salvar, Cancelar e Excluir falharam juntos na mesma mutação do CSS, não um a um.

**Conferir na tela**
- CA-8 (visual): a comparação com a base está em `specs/TESTE-14/01-alvos-de-toque/tarefas.md`, seção "Comparação com a base". No localhost, a 375 px no Dia, Detalhes e Editar/Salvar/Cancelar com a altura nova e sem rolagem horizontal.

**Antes de subir**
- Depois do pull, rode `pnpm install`: o lockfile só ganhou remoções (`@radix-ui/react-slot`).

**Decisões**
- Nenhum teste garante que o Slot não volta: decisão do desenvolvedor; a remoção foi conferida no diff.
- Lint com 0 avisos é conferência, não critério: tratado por analogia à spec 02, sem consulta ao desenvolvedor.
