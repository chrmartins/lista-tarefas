# Cache com TanStack Query e filtro com Zustand

Card: TESTE-3
Base: 867dac1136c914ce84f5c7c08e8f4b73840df539
Aprovação visual: não

## Contexto

Depois da entrega 01, migrar a infraestrutura de dados sem alterar as regras ou a experiência. A referência visual precisa ter sido capturada na base, antes de qualquer alteração relevante da aplicação; conservar os mesmos arquivos até a aprovação após 03.

## O que muda

- TanStack Query para GET e mutações de tarefas e consulta de saúde; Zustand somente para filtro, inicialmente Todas, sem persistência nem dados do servidor. Formulário e animações não vão para o store.
- Preservar validação de respostas, políticas de retry, travas, mensagens e reconciliação. Configurar explicitamente refetch e retry automático de Query para não introduzir mudanças de comportamento.
- Referências: `use-todos.ts`, `use-api-health.ts`, `todos-race.test.tsx`, `todos-ajustes.test.tsx`, `todos-completion.test.tsx` e `api-status.test.tsx`.
- Usar os testes existentes como prova das regressões; novo teste de comportamento somente para o cache compartilhado. Se providers exigirem adaptação de setup, justificar e preservar todas as expectativas.

## Fora do escopo

Mudanças visuais, Tailwind e shadcn/ui ficam em 03. Sem agenda, API pública nova, persistência, autenticação, permissões, paginação, instalação de Playwright ou verificação completa como tarefa.

## Critérios de aceite

- **CA-1** Dados dois observadores dos mesmos dados de tarefas em Query, quando uma escrita confirmada atualiza o cache, então ambos refletem o resultado.
- **CA-2** Dado o GET inicial, quando rede ou 5xx falha, então a tela permanece carregando nas tentativas, recupera em sucesso ou mostra erro após três tentativas com esperas de 1 e 2 segundos; 4xx não repete e desmontar cancela as tentativas.
- **CA-3** Dados itens inválidos no GET ou respostas de POST inválidas, quando chegam ao cliente, então os itens inválidos são descartados ou o POST falha sem adicionar tarefa; mensagens textuais 4xx são aparadas e outras falhas de POST preservam o texto com mensagem genérica.
- **CA-4** Dado o GET inicial em andamento, quando um POST confirma antes ou depois do GET, então a lista reconcilia por id sem duplicar e mantém a ordem servidor/sessão; falha tardia do GET não restaura o erro após POST confirmado.
- **CA-5** Dado um PATCH confirmado durante o GET inicial, quando o GET retorna versão antiga da tarefa, então o estado confirmado não é revertido.
- **CA-6** Dado um POST em andamento, quando ocorrem envios duplos por Enter ou clique, então só uma requisição é enviada e, após falha, a trava permite nova tentativa.
- **CA-7** Dada uma atualização de tarefa, quando o PATCH está pendente ou falha por HTTP ou rede, então o controle da tarefa fica desabilitado durante a operação, a outra tarefa continua habilitada e o estado confirmado e a mensagem de erro são preservados na falha.
- **CA-8** Dada a página, quando a pessoa cria, conclui, filtra e reabre tarefas, então a jornada mantém a ordem e os estados acessíveis dos controles.
- **CA-9** Dado o indicador de saúde, quando a consulta está pendente, retorna `ok` ou falha, então mostra respectivamente verificando, ok ou indisponível.

## Decisões tomadas sem consulta

- A referência de 01 é pré-requisito: conferir as 16 imagens em `specs/TESTE-3/01-zod-formulario-api/telas/antes/` antes de qualquer alteração relevante; se ausentes, parar e recuperar a base isoladamente, não fotografar o estado já migrado como antes. 03 usará as mesmas fixtures.
- CA-2 a CA-7 preservam os antigos CA-5 a CA-8 com testes existentes, não novos testes para as mesmas situações. Manter adicionalmente o comportamento original mesmo onde há lacunas: JSON inválido ou não-array sem retry; PATCH com JSON/item/id/`done` divergente; travas simultâneas por id e liberação após sucesso; POST não encerrar carregamento pendente; ausência de escrita ao filtrar. Os testes inspecionados não provam integralmente esses casos: registrar como não comprovados, sem ampliar testes fora das exceções aprovadas.
- `todos-race` comprova criação durante carga e resultado após GET, mas não verifica explicitamente o status de carregamento imediatamente após POST; `todos-completion` verifica que outra tarefa permanece habilitada, não dois PATCH simultâneos. O teste novo do CA-1 cobre apenas o cache novo, não serve de pretexto para duplicar cenários antigos.
- Manter os testes originais e seus nomes, inclusive números de CA de cards anteriores; adaptação de setup para provider só se indispensável, com explicação, clientes isolados e expectativas intactas. Nenhuma regra de lint/teste pode ser desligada.
- Usar `WEB_PORT=43000 API_PORT=43001` em build e execução via Turbo após conferir portas; se ocupadas, escolher outras sem matar processos. Não executar Playwright de aceite isoladamente.
- Os testes de componentes recebem o mesmo provider da aplicação por um `render` auxiliar, criando QueryClient e store novos por montagem; expectativas e nomes existentes permanecem intactos.
- No setup Vitest, as notificações de Query usam microtasks para que o agendamento interno não interfira nos testes existentes com relógio falso; não altera timers ou políticas da aplicação.
- A reconciliação acontece na publicação do cache de Query, para preservar também escritas confirmadas entre a resolução do GET e a publicação; as mutações iniciam o HTTP antes da primeira pausa para manter a trava e o envio síncronos existentes.
- Na revisão 1, o desenvolvedor autorizou um único teste adicional para CA-4: POST iniciado durante o GET, GET resolvido primeiro trazendo o mesmo id e POST confirmado depois, sem alterar os testes existentes.
