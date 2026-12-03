# Tarefas — Query e Zustand

## 1. Pré-requisito e infraestrutura

- [x] 1.1 Confirmar 01 concluída e as 16 imagens da base disponíveis em `01-zod-formulario-api/telas/antes/`, capturadas antes de alterações relevantes; se ausentes, interromper e recuperar a base isoladamente.
- [x] 1.2 Consultar skills locais e documentação Next pertinente; configurar provider Query e, se indispensável, setup isolado por teste, explicando a adaptação sem mudar expectativas.
- [x] 1.3 Migrar saúde e GET de tarefas para Query com cache compartilhado, cancelamento e políticas explícitas de retry e refetch atuais.
- [x] 1.4 Migrar POST/PATCH sem retry automático, mantendo validação, mensagens, travas síncronas por ação/id, reconciliação por id e carregamento independente de escrita.
- [x] 1.5 Usar Zustand apenas para o filtro, inicial Todas, sem persistência ou cópia de dados remotos; preservar formulário e animações.

## 2. Provas focadas

- [x] 2.1 Teste do CA-1: criar teste de componente `CA-1: ...` com dois observadores do mesmo QueryClient e escrita confirmada, demonstrando a atualização compartilhada.
- [x] 2.2 Teste do CA-2: manter `todos-ajustes.test.tsx` › `repete o GET após falha de %s e se recupera`, `após três falhas de %s mostra erro, com esperas de 1 s e 2 s`, `recupera na terceira tentativa depois de falhas de rede e 5xx`, `não repete GET 4xx` e `desmontar cancela as tentativas pendentes`.
- [x] 2.3 Teste do CA-3: manter `todos-ajustes.test.tsx` › `%s mostra a mensagem correta`, `descarta no GET item %s e preserva o válido`, `trata no POST item %s como falha` e `todos-panel.test.tsx` › `falha de rede no POST: mostra mensagem genérica e reabilita o botão`.
- [x] 2.4 Teste do CA-4: manter `todos-race.test.tsx` › `critério 1: a tarefa criada enquanto o GET carrega continua na lista depois do GET`, os dois testes `critério 2`, `ordem inversa: o GET traz a tarefa antes da resposta do POST chegar e ela aparece uma vez só` e `com o GET pendente, uma tarefa criada fica na tela e o GET que falha 3×503 depois não mostra o erro de carga`; complementar com o teste autorizado na revisão 1.
- [x] 2.5 Teste do CA-5: manter `todos-completion.test.tsx` › `preserva PATCH confirmado quando o GET inicial retorna uma versão antiga`.
- [x] 2.6 Teste do CA-6: manter em `todos-race.test.tsx` os testes `critério 3: Enter duplo antes da tela atualizar faz um único POST`, `critério 3: clique duplo em "Adicionar" antes da tela atualizar faz um único POST` e `a trava é liberada quando o envio falha: dá para tentar de novo`.
- [x] 2.7 Teste do CA-7: manter `todos-completion.test.tsx` › `CA-9: recusa HTTP e falha de rede preservam estado, mostram erro e desabilitam durante cada atualização`.
- [x] 2.8 Teste do CA-9: manter `api-status.test.tsx` › `mostra "verificando" enquanto a resposta não chega`, `mostra "API: ok" quando /api/health responde { status: "ok" }` e testes de indisponibilidade HTTP, rede e corpo.

## 3. Jornada e continuidade visual

- [x] 3.1 Jornada e2e: manter `jornada-tarefas.spec.ts` › `QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo` para CA-8; preservar passos e expectativas.
- [x] 3.2 Telas: conservar as 16 imagens de 01 e os parâmetros de captura para comparação idêntica em 03; não substituir a referência por uma imagem intermediária.
- [x] 3.3 Registrar as lacunas de prova da proposta e preservar os demais testes existentes, inclusive validação de 01, sem criar testes além do cache novo nem enfraquecer expectativas.
- [x] 3.4 Executar testes focados e jornada pelos scripts do projeto com `WEB_PORT=43000 API_PORT=43001` no build e execução; nunca Playwright de aceite isolado.

## 4. Revisão 1

- [x] 4.1 Teste do CA-4: com autorização do desenvolvedor, complementar a prova da corrida com POST iniciado durante o GET, GET resolvido primeiro e POST confirmado depois, verificando reconciliação por id e ordem sem duplicação.

## 5. Revisão 2

- [x] 5.1 Teste do CA-4: complementar o teste autorizado da corrida GET/POST para distinguir reconciliação por id de deduplicação por título: GET resolve primeiro com um item homônimo de id diferente do POST, e a confirmação mantém ambos na ordem; preservar também a verificação de id coincidente sem duplicação.
