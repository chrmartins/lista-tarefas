# Índice dos cards

| Card | Entregou | Tipos de trabalho |
|---|---|---|
| TESTE-1 | Marcar tarefas como concluídas e filtrar a lista | componente, jornada-e2e |
| TESTE-2 | Redesenho acessível da lista de tarefas | componente, estilo-visual |
| TESTE-3 | Contratos Zod e validação na API; cache com TanStack Query e filtro com Zustand; Tailwind e shadcn/ui com ajuste de escala | contrato, endpoint, troca-biblioteca |
| TESTE-4 | Campos planejados, importância e consulta por período; agenda diária e criação; atrasadas no dia; agenda semanal; calendário mensal e seletor de mês/ano | contrato, endpoint, componente, tela-nova, jornada-e2e |
| TESTE-5 | Layout da agenda em faixa de dias | tela-nova, componente, estilo-visual, jornada-e2e |
| TESTE-7 | Descrição na API e PATCH de edição; painel de detalhes na linha; edição no painel | contrato, endpoint, componente, jornada-e2e |
| TESTE-8 | Persistir as tarefas num PostgreSQL com Prisma | migracao, infra-banco, endpoint |
| TESTE-9 | Poder excluir uma tarefa | endpoint, componente, estilo-visual, jornada-e2e |
| TESTE-10 | Poder desfazer a exclusão logo depois de excluir | endpoint, migracao, componente, jornada-e2e |
| TESTE-11 | Busca de tarefas por texto e filtros: API e campo na tela | endpoint, migracao, contrato, componente, estilo-visual, jornada-e2e |
| TESTE-12 | Refatoração sem mudar comportamento: painel e detalhes quebrados em componentes; controles trocados por componentes de base (shadcn/ui, sem Radix nos novos); CSS antigo removido do globals.css | refatoracao, componente, troca-biblioteca, estilo-visual, jornada-e2e |
| TESTE-13 | Tirar o fundo azul da lista de tarefas no Dia: as linhas ficam sobre o fundo escuro, com separador fino | estilo-visual, jornada-e2e |
| TESTE-14 | Alvos de toque conforme o DESIGN.md; Button sem Radix Slot; 4 avisos no-base-to-string zerados | estilo-visual, jornada-e2e, troca-biblioteca, refatoracao, componente |
| TESTE-15 | Pastas por domínio em `domains/todos/` (com subpastas), `use-todos.ts` quebrado em 4 arquivos de dados e CSS por domínio (`globals.css` com o compartilhado) | refatoracao, estilo-visual, jornada-e2e |
| TESTE-16 | Kanban num segundo domínio: quadro com raias editáveis e cartões (arrastar, ou mover pelo menu), no layout com cabeçalho e barra lateral; CSS compartilhado sai do `todos.css` | migracao, endpoint, contrato, refatoracao, tela-nova, componente, estilo-visual, jornada-e2e |
| TESTE-17 | Cartão do Kanban em tela quase cheia (variante `fullscreen` do Dialog, topo, descrição e rodapé fixos, Ctrl/Cmd+Enter); tema claro e escuro com menu; barra lateral, raias e diálogo redesenhados sem bordas | componente, estilo-visual, jornada-e2e |
| TESTE-18 | Mural de recados: papéis com posição e tamanho salvos na API, criar, editar, excluir com Desfazer, arrastar e redimensionar no computador, grade de 2 colunas no celular | migracao, endpoint, contrato, tela-nova, componente, estilo-visual, jornada-e2e |
| TESTE-19 | Vários projetos no Kanban: a migração transforma o quadro atual em "Meu quadro", lista na barra lateral, rotas `/kanban/<id>`, criar, renomear e excluir projeto | migracao, endpoint, contrato, componente, tela-nova, estilo-visual, jornada-e2e |
| TESTE-20 | Contas de usuário: cadastro, entrar e sair, sessão em cookie, tarefas, mural e Kanban por conta (um mês grátis só gravado) | endpoint, migracao, contrato, autenticacao, tela-nova, componente, jornada-e2e |
| TESTE-21 | Assinatura de R$ 9,90/mês com Stripe (checkout, portal e webhook) e modo leitura quando o grátis acaba: a API barra escritas com 402, e o web mostra o aviso e trava os controles | migracao, endpoint, contrato, integracao-externa, componente, tela-nova, jornada-e2e |
| TESTE-22 | Limpar concluídas: botão que apaga de uma vez as tarefas concluídas à vista, com confirmação e aviso; trava no modo leitura | contrato, endpoint, componente, estilo-visual, jornada-e2e |
| TESTE-23 | Envio de e-mail pela API com o Resend (SDK, gateway trocável, sem efeito quando não configurado) | endpoint, integracao-externa, config |
| TESTE-24 | Recuperação de senha por e-mail: link de 1 hora e uso único, telas /esqueci-senha e /redefinir-senha | endpoint, migracao, componente, integracao-externa |
