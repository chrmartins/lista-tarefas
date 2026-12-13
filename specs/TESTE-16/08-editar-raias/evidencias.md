# Evidências: 08 editar raias

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-1: Salvar renomeia na hora (aparado), envia o PATCH, fecha o campo e o foco volta ao ⋯ da raia" | provado |
| CA-1 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-1: Enter no campo salva" | provado |
| CA-1 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-1: %s fecha o campo sem mudar o nome nem enviar nada, e o foco volta ao ⋯" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "renomeia a raia que criou: Enter salva, o nome muda e continua depois de recarregar" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-2: nome %s mostra o erro e não envia nada" | provado |
| CA-2 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-2: o campo aceita no máximo 50 caracteres" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-3: \"Mover para a direita\" na primeira troca com a vizinha na hora, envia a posição e leva o foco ao ⋯ da raia movida" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-3: \"Mover para a esquerda\" na última troca com a vizinha e envia a posição" | provado |
| CA-3 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-3: \"esquerda\" está desabilitado na primeira e \"direita\" na última" | provado |
| CA-3 | e2e | apps/e2e/tests/jornada-kanban.spec.ts › "CA-1: raiz leva a /tarefas; CA-2: menu lateral leva a /kanban e de volta; CA-5: sem recarregar" › "move a raia para a esquerda: ela passa à frente de Feito, o foco fica no ⋯ dela e a ordem sobrevive à recarga" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-4: raia sem cartões: \"Apagar a raia …?\" com o foco em Cancelar; Apagar remove a raia e envia o DELETE" | provado |
| CA-4 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-4: %s fecha a confirmação sem apagar e o foco volta ao ⋯ da raia" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-5: com 3 cartões a confirmação diz quantos são e oferece só as outras raias; \"Mover e apagar\" leva os cartões ao fim, na ordem" | provado |
| CA-5 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-5: escolher outro destino leva os cartões para ele" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-6: com uma raia só, \"Apagar raia\" fica desabilitado e o motivo está à vista no menu" | provado |
| CA-6 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-6: com mais de uma raia o motivo não aparece e \"Apagar raia\" está habilitado" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/raias-erros.test.tsx › "CA-7: ${verbo} recusado por %s volta ao estado de antes e mostra o alerta" | provado |
| CA-7 | componente | apps/web/src/domains/kanban/tests/raias-erros.test.tsx › "CA-7: depois do erro de renomear só o nome antigo existe no quadro" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/raias-erros.test.tsx › "CA-8: dois movimentos seguidos saem na ordem e a tela termina na ordem do último, mesmo com a primeira resposta demorando" | provado |
| CA-8 | componente | apps/web/src/domains/kanban/tests/raias-erros.test.tsx › "CA-8: se o primeiro movimento falha com a segunda já na fila e a segunda passa, a tela termina igual ao servidor (o quadro é buscado de novo)" | provado |
| CA-9 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-9: dois cliques seguidos em \"%s\" enviam um DELETE só" | provado |
| CA-10 | componente | apps/web/src/domains/kanban/tests/raias-editar.test.tsx › "CA-10: abrir \"Apagar raia\" em outra raia fecha a primeira confirmação: só uma fica aberta" | provado |
| CA-11 | e2e | apps/e2e/tests/layout-navegacao.spec.ts › "CA-11: o menu da raia e a confirmação de apagar cabem na largura da tela e os botões têm ao menos 32 px" | provado |

Notas (mutações do revisor, todas restauradas e conferidas por diff):
- Cancelar sozinho (CA-1 e CA-4): com o `onClick` do botão sem efeito, só o teste do Cancelar falha (rename e confirmação); Esc segue passando. PATCH (CA-1): sem o aparo (`onSave(value)`) e com a chave errada (`{ nome }`), o teste de Salvar falha.
- Foco no ⋯ (CA-3): o teste mede o resultado (`toHaveFocus`), não o código do fluxo. Com `button.blur()` no lugar do foco final, 7 testes falham (CA-1, CA-3 e CA-4). O código de foco do fluxo é redundante com o `MenuButton`; o critério tem prova pelo resultado.
- CA-11 "dentro da tela": `min-width: 30rem` em `.kanban-prompt` falha em "confirmação: direita"; em `.kanban-menu-items`, falha em "menu da raia: esquerda" (-91 px). Sem as mutações, 19 e2e (layout-navegacao e jornada-kanban) passam.
- O "CA-7: ${verbo} …" e os nomes com `%s` são `it.each` (3 verbos × 4 recusas; 2 casos): o nome está como no código. Aviso: o cache do Turbo devolveu o build mutado depois da restauração; só `turbo run build --force` o limpou (build atual limpo).
- Não medido: o "Kanban" (h2 com `tabIndex={-1}`) recebe o anel padrão do navegador se a pessoa apagar pelo teclado; ninguém conferiu a aparência (sem CSS de foco nesse título).

Veredito: APROVADO
