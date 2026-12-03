# Tarefas — contratos, formulário e API

## 1. Referência antes da aplicação

- [x] 1.1 Consultar skills locais e documentação instalada do Next; conferir portas 43000/43001 e identificar tokens, testes e estados atuais.
- [x] 1.2 Preparar gerador `apps/e2e/tests/telas.spec.ts`, condicionado a `TELAS_DIR`, script `test:telas` com builds via Turbo, repasse de variáveis e ignore também para `specs/*/*/telas/`; Playwright já existe.
- [x] 1.3 Telas: antes de qualquer alteração relevante da aplicação, capturar em `specs/TESTE-3/01-zod-formulario-api/telas/antes/` somente vazia, com tarefas, carregando e erro de carga, com rotas e relógio determinísticos, dois temas, 375×812 e 1280×800 e movimento reduzido; guardar as 16 imagens até a aprovação após 03.

## 2. Contratos e API

- [x] 2.1 Adicionar Zod a contracts; exportar esquemas e tipos compatíveis para criação e atualização.
- [x] 2.2 Aplicar esquemas no service, mantendo validação e precedência do id, mensagens, status e efeitos; controller continua apenas mapeando HTTP.
- [x] 2.3 Teste do CA-1: criar testes unitários de esquemas chamados `CA-1: ...` para limites pós-trim, tipos, corpo ausente e booleanos.
- [x] 2.4 Teste do CA-2: manter sem mudar expectativas `apps/api/test/todos.e2e-spec.ts`, em especial `conta o limite depois do trim (200 caracteres com espaços nas pontas é aceito)`, `um POST inválido não consome o id: a próxima tarefa criada recebe o id 1` e os testes PATCH `CA-1` a `CA-5`; manter também `todos.service.spec.ts`.

## 3. Formulário e jornada

- [x] 3.1 Integrar react-hook-form e o esquema ao formulário sem alterar textos, ARIA, limpeza apenas em sucesso ou comportamento de falha.
- [x] 3.2 Teste do CA-3: manter `todos-panel.test.tsx` › `erro 400: mostra a message da api em role="alert", mantém a lista e o texto digitado`, sem alterar expectativas; registrar a limitação do mock descrita na proposta.
- [x] 3.3 Jornada e2e: manter `jornada-tarefas.spec.ts` › `QA: cria pelo Enter e pelo botão, conclui, filtra, reabre e valida o campo` como prova do CA-4 e parcial do CA-3, sem mudar expectativas; complementar CA-3 na revisão 1.
- [x] 3.4 Registrar lacunas de prova descritas na proposta; não adicionar testes de formulário ou HTTP nem presumir cobertura dos cenários não exercitados.
- [x] 3.5 Executar testes focados de esquemas, componente, HTTP e jornada pelos scripts do projeto; builds e execução e2e com `WEB_PORT=43000 API_PORT=43001`, nunca Playwright de aceite isolado.

## 4. Revisão 1

- [x] 4.1 Teste de componente CA-3 autorizado: verificar conteúdo e estados da lista, texto e mensagem associados ao campo, e ausência de POST ao enviar espaços.
- [x] 4.2 Pedir orientação sobre as lacunas conhecidas de UI vazia/201 caracteres, tratamento de 400 real e demais mensagens PATCH não exercitadas: aceitas pelo usuário nesta spec limitada, sem testes adicionais.
- [x] 4.3 Pedir orientação sobre o conflito entre preservar a jornada com `tarefas.last()` e o e2e de movimento preexistente e as regras de `sdd-e2e`: o usuário orientou preservar os testes sem alterações.
- [x] 4.4 Testes HTTP CA-2 autorizados: preservar tarefas preexistentes e id após POST inválido; comprovar status, mensagens e precedência dos erros coexistentes de PATCH sem alterar a lista.

## 5. Revisão 2

- [x] 5.1 Registrar decisão do fluxo SDD sobre a exceção à regra de localizar itens criados na jornada preexistente, sem alterar o teste.
- [x] 5.2 Registrar decisão do fluxo SDD sobre a exceção à regra que proíbe medir movimento no e2e preexistente, sem alterar o teste.
