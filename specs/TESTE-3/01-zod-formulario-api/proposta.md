# Contratos Zod, formulário e validação na API

Card: TESTE-3
Base: 867dac1136c914ce84f5c7c08e8f4b73840df539
Aprovação visual: não

## Contexto

A descrição vigente é a migração da lista, não a antiga agenda. Esta é a primeira de três entregas, mantendo interface e comportamento. Antes de qualquer mudança relevante na aplicação, registrar a referência visual que será usada até a aprovação após a entrega 03.

## O que muda

- Publicar esquemas Zod de criação e atualização em `@lista-tarefas/contracts`; usá-los no service Nest e no formulário com react-hook-form, preservando contrato, precedência de validação, mensagens e efeitos.
- Capturar a referência da base antes de mexer na aplicação. Referências: `todos.service.ts`, `todos.e2e-spec.ts`, `todos-panel.tsx`, `todos-panel.test.tsx` e `jornada-tarefas.spec.ts`. Seguir skills locais e documentação instalada do Next.
- Preservar todos os testes e expectativas existentes. Além dos testes novos dos esquemas Zod, a volta 1 autorizou testes focados HTTP e de componente apenas para as lacunas de CA-2 e CA-3. Não renomear testes antigos para encaixar estes números de CA.

## Fora do escopo

TanStack Query, Zustand, Tailwind e shadcn/ui ficam nas entregas seguintes. Não mudar API pública, domínio, conteúdo, persistência em memória, autenticação, permissões, paginação ou visual; não instalar Playwright, implementar agenda nem executar a verificação completa como tarefa.

## Critérios de aceite

- **CA-1** Dados os esquemas compartilhados, quando recebem títulos vazios, tipos inválidos ou títulos acima de 200 caracteres após trim, ou `done` não booleano, então rejeitam a entrada; aceitam e aparam título válido de até 200 caracteres e aceitam `done` booleano.
- **CA-2** Dados os endpoints de tarefas, quando recebem criação válida ou inválida e atualização válida, corpo inválido ou id inválido ou inexistente, então mantêm os status e efeitos atuais, inclusive título aparado, respostas 400/404, nenhuma alteração em falha e nenhum id consumido por POST inválido.
- **CA-3** Dado o formulário, quando a pessoa envia apenas espaços, então vê a mensagem atual associada ao campo, mantém o texto e a lista e não cria tarefa.
- **CA-4** Dada a lista, quando a pessoa cria pelo Enter e pelo botão, conclui, filtra e reabre tarefas, então as tarefas aparecem na ordem de criação e os controles mantêm os estados acessíveis atuais.

## Decisões tomadas sem consulta

- Sequência obrigatória: 01 → 02 → 03. As 16 imagens de referência ficam em `specs/TESTE-3/01-zod-formulario-api/telas/antes/`, fora do git; 02 e 03 dependem delas e não as substituem por capturas de uma aplicação já migrada. Se perdidas, interromper e recuperar uma execução isolada da base, sem alterar branch nem dados do desenvolvedor.
- Capturar somente vazia, com tarefas pendentes e concluídas, carregando e erro de carga, em claro/escuro e 375×812/1280×800; dados, relógio, rotas e preferência de movimento reduzido idênticos no antes/depois. O gerador de telas não é teste novo de comportamento.
- Lacunas conhecidas: os testes de componente do formulário cobrem espaços, não campo vazio ou 201 caracteres na UI; a jornada não verifica requisições para entrada inválida. Os esquemas novos cobrem os limites, mas não provam sua integração em todos esses casos. Os testes HTTP de PATCH não verificam texto de todas as mensagens; a volta 1 cobre a precedência entre erros coexistentes. Preservar também esses comportamentos da proposta original e não inventar testes além das exceções aprovadas.
- O formulário atual envia inválidos à API; validação local pode evitar o POST, desde que preserve as expectativas observáveis. A cobertura existente do mock 400 para espaços pode passar pela validação local sem provar o tratamento da resposta 400.
- Usar `WEB_PORT=43000 API_PORT=43001` no build e execução via Turbo após conferir portas; se ocupadas, usar outras, sem matar processos. Playwright de aceite nunca isolado.
- A submissão valida sincronicamente os valores do react-hook-form pelo esquema e mantém o título digitado no POST; o service continua responsável por apará-lo. A validação síncrona preserva a trava de envio duplo e as expectativas existentes.
- O gerador recusa sobrescrever imagens existentes: capturas posteriores devem usar outro diretório, preservando a referência original.
- Na volta 1, o desenvolvedor autorizou testes focados adicionais somente para as lacunas de CA-2 e CA-3: POST inválido com tarefas preexistentes, precedência dos erros de PATCH e preservação da lista sem POST para espaços. Permanecem pendentes de orientação os demais casos de UI e a adequação dos e2e preexistentes.
- Na volta 2, por decisão expressa do usuário, preservar sem alterações nem enfraquecimento de expectativas os testes e2e preexistentes: a jornada `jornada-tarefas.spec.ts` usa `tarefas.last()` para verificar as tarefas criadas, e `acessibilidade.spec.ts` mede movimento por estilos computados e eventos. Essas escolhas divergem das recomendações atuais de independência/localização dos itens e de não medir movimento em e2e; ficam documentadas como dívida anterior, fora do escopo desta entrega. Qualquer refatoração exige escopo e autorização próprios.
