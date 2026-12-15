# Evidências: Mural, criar, editar, mudar a cor e excluir com Desfazer

Rodada de revisão: 2 (ajuste "pode criar vazio")

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/domains/mural/tests/mural-criar.test.tsx › "CA-1: \"+ Novo recado\" cria um rascunho no primeiro espaço livre, com o campo focado, a barra e a tela rolando até ele" | provado |
| CA-1 | componente | apps/web/src/domains/mural/tests/mural-criar.test.tsx › "CA-1: clicar de novo com um rascunho vazio aberto salva esse vazio e deixa um só rascunho novo" | provado |
| CA-1 | componente | apps/web/src/domains/mural/tests/mural-criar.test.tsx › "CA-1: clicar de novo com um rascunho escrito salva esse e abre um só rascunho novo" | provado |
| CA-1 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-1: primeiro espaço livre para o recado novo (14x14, 1rem de folga, a partir de 1,5; 1,5)" › "acha o espaço entre dois recados na primeira linha" | provado |
| CA-1 | unitário | apps/web/src/domains/mural/lib/geometria.test.ts › "CA-1: primeiro espaço livre para o recado novo (14x14, 1rem de folga, a partir de 1,5; 1,5)" › "mural cheio: 1,5rem abaixo do recado mais baixo" | provado |
| CA-1 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-1: cola um recado por \"+ Novo recado\", digitando, e salva com Ctrl+Enter; recarrega e ele continua" | provado |
| CA-2 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-2: clicar no texto abre o campo com o texto, o cursor no fim, 280 caracteres (também ao colar) e a barra com as cores, Excluir e Pronto" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-3: %s fecha a edição, mostra o texto aparado e manda PATCH só com o text" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-3: %s sem mudança (só espaços a mais) não manda nenhum pedido" | provado |
| CA-3 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-3: Enter sem Ctrl ou ⌘ não fecha a edição (quebra a linha)" | provado |
| CA-3 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-3 e CA-4: edita o texto e troca a cor pela barra; recarrega e continua" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-4: a cor pela barra muda o papel antes da resposta, passa o aria-pressed e o ✓ e manda PATCH só com a color" | provado |
| CA-4 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-4: a cor por \"Mudar cor\" no ⋯ muda o papel antes da resposta, passa o aria-pressed e o ✓ e manda PATCH só com a color" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-criar.test.tsx › "CA-5: fechar o rascunho com texto faz o POST com texto, cor, x, y e 14x14, e o recado passa a ter o id do servidor" | provado |
| CA-5 | componente | apps/web/src/domains/mural/tests/mural-criar.test.tsx › "CA-5: fechar o rascunho sem texto faz o POST com texto vazio e o recado fica no mural com o id do servidor" | provado |
| CA-5 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-5 (ajuste): toca em \"+ Novo recado\" e em \"Pronto\" sem escrever; o recado vazio fica e continua depois de recarregar" | provado |
| CA-6 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-6: o recado salvo esvaziado faz o PATCH com texto vazio e continua no mural, sem aviso de exclusão" | provado |
| CA-7 | componente | apps/web/src/domains/mural/tests/mural-menu.test.tsx › "CA-7: o ⋯ \"Ações do recado\" vem logo depois do texto, abre o painel com \"Mudar cor\" e \"Excluir\" na ordem do Tab, e Esc fecha com o foco de volta no ⋯" | provado |
| CA-7 | componente | apps/web/src/domains/mural/tests/mural-menu.test.tsx › "CA-7: o recado ainda sem id do servidor (em envio) não tem ⋯" | provado |
| CA-7 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-7: abre o ⋯ pelo teclado, o Tab percorre \"Mover para frente\", os tamanhos, as cores e \"Excluir\", e Esc fecha com o foco no ⋯" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-8: Excluir pela %s some com o recado antes da resposta, manda DELETE, mostra o aviso e foca \"+ Novo recado\"" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-8: o aviso some em 8 s" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-8: hover e foco no aviso pausam o relógio, e ao sair ele recomeça 8 s" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-8: com hover o aviso some de qualquer jeito 50 s depois da exclusão" | provado |
| CA-8 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-8: uma nova exclusão substitui o aviso (um só, para o último recado)" | provado |
| CA-8 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-8: exclui de novo, o aviso some sozinho e, recarregando, o recado não volta" | provado |
| CA-9 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-9: Desfazer traz o recado de volta com a mesma posição, tamanho, cor e camada, tira o aviso e foca o ⋯ dele" | provado |
| CA-9 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-9: Desfazer com %s mostra o alerta no aviso e mantém o \"Desfazer\"" | provado |
| CA-9 | componente | apps/web/src/domains/mural/tests/mural-excluir.test.tsx › "CA-9: Desfazer recusado com 410 mostra o motivo no aviso e encerra o Desfazer" | provado |
| CA-9 | e2e | apps/e2e/tests/jornada-mural.spec.ts › "CA-1: menu lateral leva ao Mural sem recarregar; CA-5: os recados aparecem nos lugares salvos" › "CA-8 e CA-9: exclui pelo ⋯, o aviso aparece e \"Desfazer\" o traz de volta no mesmo lugar" | provado |
| CA-10 | componente | apps/web/src/domains/mural/tests/mural-erros.test.tsx › "CA-10: ${nome} recusado por %s volta ao mural de antes e mostra o alerta acima do painel citando o recado" | provado |
| CA-10 | componente | apps/web/src/domains/mural/tests/mural-erros.test.tsx › "CA-10: depois do 404 a lista buscada de novo é a do servidor" | provado |
| CA-11 | componente | apps/web/src/domains/mural/tests/mural-editar.test.tsx › "CA-11: texto e depois cor no mesmo recado com a primeira resposta atrasada: os pedidos saem na ordem e a tela fica com os dois valores novos" | provado |
| CA-12 | visual | localhost: /mural › clicar no texto de um recado (barra de edição), abrir o ⋯ (menu), excluir (aviso no pé), nos dois temas; comparar com specs/TESTE-18/prototipo/int-editar.png e int-menu.png | conferir |

Notas:
- CA-12 não foi conferido por ninguém (Aprovação visual: não; nenhuma imagem gerada).
- Os passos novos da jornada (CA-1, 3, 4, 7, 8, 9) não foram vistos falhar um a um; cada um desses critérios tem também um teste de componente visto falhar.
- Rodada 2 julgou só o ajuste (CA-1 segundo clique, CA-5, CA-6 e o passo novo da jornada), por leitura, com o resultado informado (mural + estrutura 115, jornada --repeat-each=2); as tarefas 2.8 e 2.9 descrevem o comportamento antigo e foram substituídas por 5.4 e 5.5.
- `DESIGN.md` ainda diz que o papel corta o texto com `overflow: clip`; agora o corte está no botão do texto (`.note-body`), sem efeito na tela.

Veredito: APROVADO
