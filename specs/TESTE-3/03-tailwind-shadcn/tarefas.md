# Tarefas — Tailwind, shadcn/ui e comparação

## 1. Pré-requisito e migração

- [x] 1.1 Confirmar 01 e 02 concluídas e 16 imagens da base preservadas desde antes das alterações relevantes; se faltarem, interromper e recuperar a base isoladamente.
- [x] 1.2 Consultar skills locais e documentação instalada do Next; mapear tokens e componentes atuais dos dois temas.
- [x] 1.3 Integrar Tailwind e componentes shadcn/ui necessários, preservando semântica, conteúdo, layout, ilustrações, estados, foco e tokens.
- [x] 1.4 Preservar gatilhos de entrada, saída e skeleton, filtragem rápida e limpeza de saídas e animações ativas com movimento reduzido.

## 2. Provas de regressão

- [x] 2.1 Jornada e2e: manter `jornada-tarefas.spec.ts` › `QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo` para CA-1, sem mudar expectativas.
- [x] 2.2 Teste do CA-2: manter `acessibilidade.spec.ts` › `CA-3: mantém título longo e controles utilizáveis sem overflow em larguras estreitas`, `CA-10: elimina movimento sob preferência reduzida e mantém as ações disponíveis`, `CA-11: mantém contraste AA de texto, componentes e foco nos dois temas` e `CA-12: opera formulário, filtros e conclusão por teclado em ambos os temas`.
- [x] 2.3 Teste do CA-3: manter em `todos-estados-e-animacoes.test.tsx` os testes `CA-4: mostra skeleton e texto acessível enquanto o GET carrega, com o formulário utilizável, e troca pelo resultado`, `CA-4: troca o skeleton pelo erro quando o GET falha`, `CA-6: só a tarefa criada pelo POST recebe a animação de entrada, que termina ao fim da animação`, `CA-7: check e risco só depois do PATCH confirmado, e voltam ao reabrir` e `CA-8: ao filtrar, a tarefa que sai fica animando oculta e some no fim, restando só as corretas na ordem`.
- [x] 2.4 Preservar os demais testes existentes de validação, respostas, corridas e filtros; só adaptar setup para providers se indispensável e explicar; verificações de nomes de classes podem ser reescritas com intenção e limites equivalentes, sem apagar, pular ou enfraquecer testes.
- [x] 2.5 Registrar as lacunas de prova da proposta; não criar testes de comportamento adicionais.
- [x] 2.6 Executar testes focados e jornada pelos scripts do projeto, com `WEB_PORT=43000 API_PORT=43001` no build e execução; nunca Playwright de aceite isolado.

- [x] 2.7 Ajuste solicitado na aprovação: reduzir a escala visual aproximadamente a 80%, preservando comportamento, responsividade, acessibilidade e zoom do navegador (CA-4).
- [x] 2.8 Rodar testes existentes do pacote web, acessibilidade e jornada repetida duas vezes nas portas alternativas, sem adicionar testes.

## 3. Comparação e aprovação

- [x] 3.1 Telas: após a verificação do fluxo, gerar em `specs/TESTE-3/03-tailwind-shadcn/telas/depois/` as mesmas 16 capturas de 01: vazia, com tarefas, carregando e erro de carga, em dois temas e 375×812/1280×800, com fixtures, relógio e movimento reduzido idênticos (CA-4).
- [x] 3.2 Comparar os 16 pares antes/depois considerando a redução intencional de escala e as ressalvas de acessibilidade; conferir hover e movimento ao vivo sem capturas adicionais, apresentar diferenças e parar para aprovação visual do desenvolvedor antes da revisão.
