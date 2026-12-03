# Evidências: TESTE-3 — Tailwind, shadcn/ui e escala

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/jornada-tarefas.spec.ts › "QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-11: mantém contraste AA de texto, componentes e foco nos dois temas" | provado |
| CA-2 | e2e | apps/e2e/tests/acessibilidade.spec.ts › "CA-12: opera formulário, filtros e conclusão por teclado em ambos os temas" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx › "CA-4: mostra skeleton e texto acessível enquanto o GET carrega, com o formulário utilizável, e troca pelo resultado" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx › "CA-4: troca o skeleton pelo erro quando o GET falha" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx › "CA-6: só a tarefa criada pelo POST recebe a animação de entrada, que termina ao fim da animação" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx › "CA-7: check e risco só depois do PATCH confirmado, e voltam ao reabrir" | provado |
| CA-3 | componente | apps/web/src/features/todos/todos-estados-e-animacoes.test.tsx › "CA-8: ao filtrar, a tarefa que sai fica animando oculta e some no fim, restando só as corretas na ordem" | provado |
| CA-4 | visual | telas/depois/com-tarefas-light-desktop.png e demais capturas, comparadas com 01-zod-formulario-api/telas/antes/ | aprovado pelo desenvolvedor |

## Observações

- O desenvolvedor aprovou as capturas após o ajuste de escala; o cartão no desktop passou de aproximadamente 768 para 614 px.
- O desenvolvedor aprovou o visual e confirmou ter conferido hover e movimento ao vivo. O verificador não teve acesso visual ao navegador.
- Permanecem as lacunas de prova aceitas na proposta: mudanças rápidas de filtro e limpeza de animações ativas ao alterar a preferência de movimento reduzido.
- Segundo o verificador, build, lint, typecheck, testes, aceite e as 16 capturas passaram; parte dos resultados veio do cache Turbo.
