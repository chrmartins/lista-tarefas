/sdd TESTE-20 — Contas de usuário: cadastro, login e dados por pessoa

## Objetivo
Transformar o Fluxo, que hoje é de um dono só e está aberto em `fluxo.cmts.com.br`, num app com contas. Cada pessoa cria a conta com e-mail e senha, entra, sai e vê **só os próprios** dados: tarefas, mural e projetos do Kanban. A conta nasce com **um mês grátis**: este card só grava e mostra a data. A cobrança de R$ 9,90/mês e o que acontece quando o mês acaba ficam para o card seguinte (ver "Preparar a assinatura").

O desenho é nosso: não segue nenhum outro projeto.

## Comportamento esperado

### Cadastro (`/cadastro`)
- Campos: Nome, E-mail, Senha (com botão mostrar/ocultar) e o botão "Criar conta". Link "Já tenho conta" leva a `/entrar`.
- Regras, que valem também no servidor:
  - nome de 1 a 60 caracteres;
  - e-mail válido, guardado em minúsculas e sem espaços nas pontas;
  - senha de 8 a 128 caracteres.
- Erros perto do campo, em português: "Informe seu nome", "E-mail inválido", "A senha precisa ter pelo menos 8 caracteres". E-mail já usado mostra "Já existe uma conta com esse e-mail", com o link para entrar.
- Deu certo: a pessoa já entra logada e vai para `/tarefas`.
- Texto curto embaixo do botão: "Grátis por 30 dias. Depois, R$ 9,90 por mês."

### Entrar (`/entrar`)
- Campos E-mail e Senha, botão "Entrar" e link "Criar conta".
- E-mail ou senha errados mostram sempre a mesma mensagem, "E-mail ou senha incorretos", sem dizer qual dos dois errou.
- Muitas tentativas erradas (10 em 15 minutos, por e-mail e por IP) dão 429, com a mensagem "Muitas tentativas. Tente de novo em alguns minutos." O mesmo limite vale para o cadastro (10 contas por hora por IP).
- Botão desabilitado enquanto envia, para o clique duplo não mandar o pedido duas vezes.

### Sessão e rotas protegidas
- Quem não está logado e abre qualquer página do app vai para `/entrar`. Depois de entrar, volta à página que tinha pedido, desde que seja um caminho interno.
- Quem já está logado e abre `/entrar` ou `/cadastro` vai para `/tarefas`.
- A sessão dura 30 dias e se renova com o uso. Se ela vencer no meio do uso, a próxima chamada da API recebe 401 e a tela leva para `/entrar`, sem quebrar e sem perder a página pedida.
- Recarregar a página mantém a pessoa logada.

### Conta no cabeçalho
- No rodapé da barra lateral (e na gaveta do celular), o nome da pessoa com um menu: "Grátis até dd/mm" (só informativo, em `--color-muted`) e "Sair".
- "Sair" encerra a sessão no servidor e leva a `/entrar`. Voltar com o botão do navegador não mostra os dados.

### Dados por pessoa
- Tarefas, recados do mural e projetos do Kanban (com as raias e os cartões) pertencem a uma conta. Cada pessoa lista, cria, edita, move e exclui só o que é seu.
- O recurso de outra conta responde **404**, igual a um que não existe, para não revelar que ele existe. Vale para ler, editar, mover e excluir, e também para o id de raia ou cartão mandado no corpo do pedido.
- Regras que hoje são globais passam a valer por conta:
  - nome de projeto único;
  - ordem e posição do mural, das raias e dos cartões;
  - busca de tarefas.
  Duas contas podem ter um projeto com o mesmo nome.
- Conta nova começa vazia: o Kanban mostra "Crie seu primeiro projeto", como hoje sem projetos.

## API e dados
- Modelo `User`: id, nome, e-mail único (em minúsculas), hash da senha com **argon2id**, `createdAt` e `gratisAte` (createdAt + 30 dias, gravado no cadastro). A senha nunca sai da API nem aparece em log.
- **Sessão em cookie httpOnly**, guardada no banco (modelo `Session`). O banco guarda só o **hash** do token, com validade e último uso. O navegador só fala com o Next, que repassa o `/api`, então o cookie fica no mesmo domínio.
  - Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` em produção.
  - `SameSite=Lax` com escrita só por POST/PATCH/DELETE protege contra CSRF. Escreva na proposta por que isso basta.
  - Sair apaga a sessão no banco. Sessões vencidas são apagadas, no login ou numa limpeza, decida qual.
- Endpoints (formato final a critério do planejador, com um formato de resposta por endpoint):
  - `POST /api/auth/cadastro`
  - `POST /api/auth/entrar`
  - `POST /api/auth/sair`
  - `GET /api/auth/eu`, que devolve id, nome, e-mail e `gratisAte`, ou 401.
- **Guard global no Nest:** toda rota exige sessão, exceto `/api/health`, cadastro e entrar. O service recebe o usuário da sessão, nunca um id vindo do cliente.
- Coluna `userId` em `Todo`, `Note` e `Board`. Raias e cartões pertencem à conta pelo quadro. Índices por `userId` onde as listas filtram. A regra de nome único de projeto passa a ser por conta.
- **Dados que já existem não se perdem:** a **primeira conta criada** herda os dados que estão sem dono, na mesma transação do cadastro. É assim que o banco de desenvolvimento do dono continua com as tarefas e os projetos dele. Produção hoje está vazia. Prove isso no teste da migração (skill `migracao-prisma`) e decida, justificando, se `userId` fica obrigatório agora ou numa migração seguinte.
- Limite de tentativas no login e no cadastro (pode ser `@nestjs/throttler` ou equivalente, decida). Acrescente o `helmet` na API.
- Tipos em `@lista-tarefas/contracts` e validação no service, com o zod que já usamos.

## Web
- Páginas `app/entrar` e `app/cadastro`, fora do layout com barra lateral: um cartão centralizado com a marca Fluxo, nos tokens e componentes que já existem (`components/ui`). Siga o `DESIGN.md` e acrescente nele as regras de login e conta, cada uma com o porquê.
- Proteção de rota no Next: nesta versão o "middleware" pode ter outro nome ou API. Consulte `node_modules/next/dist/docs/` antes de escrever. A proteção da tela é conveniência; quem garante o acesso é a API.
- Domínio novo `domains/conta/` (formulários, hook da sessão, menu da conta). A barra lateral importa só pelo `index.ts`, seguindo `domains/estrutura.test.ts`.
- 401 de qualquer chamada leva a `/entrar` num ponto só (no cliente de fetch), não em cada tela.

## Preparar a assinatura (não implementar agora)
- `gratisAte` é o único campo de cobrança deste card. Ninguém é bloqueado quando ele vence.
- Na proposta, registre em "Fora do escopo" o que fica para o card da Stripe:
  - assinatura de R$ 9,90/mês;
  - o que acontece quando o mês grátis vence (bloquear ou modo leitura);
  - webhook e portal do cliente.

## Testes (um por critério de aceite)
- **API:**
  - cadastro: e-mail repetido, também com outra caixa ou com espaços; nome, e-mail e senha inválidos;
  - entrar com senha certa e errada (mensagem igual nos dois casos de erro) e o 429;
  - sair invalida a sessão; sessão vencida dá 401; rota sem sessão dá 401;
  - **conta A não lê, não edita, não move e não exclui nada da conta B** (404), em tarefas, mural, projetos, raias e cartões, incluindo o id mandado no corpo;
  - nome de projeto repetido entre contas é permitido;
  - migração e herança dos dados sem dono pela primeira conta;
  - a resposta nunca traz a senha nem o hash.
- **Web (Vitest):** validação dos formulários, mensagens de erro, mostrar/ocultar senha, botão desabilitado ao enviar, menu da conta com "Grátis até" e "Sair".
- **E2E (Playwright):**
  - criar conta, cair em `/tarefas`, criar uma tarefa, sair e entrar de novo;
  - duas contas não veem os dados uma da outra;
  - página protegida sem login vai a `/entrar` e volta à página pedida;
  - celular a 375 px.
- **Os e2e, os testes HTTP, o `test:qa` e o `test:telas` que já existem passam a precisar de login.** Crie um preparo comum (usuário criado pela API e sessão reaproveitada por `storageState`, com uma conta por teste ou por arquivo para os testes não dependerem uns dos outros) e ajuste só o preparo, sem mudar o que eles conferem.

## Fora deste card
Login com Google, recuperar senha e confirmar e-mail (precisam de um serviço de e-mail), trocar senha e editar perfil, excluir a conta (LGPD), cobrança na Stripe e bloqueio ao fim do mês grátis, área de administração, compartilhar projeto entre contas.

## Antes de começar
Crie o branch `release/TESTE-20` a partir da `main` atualizada (com o PR #54 do deploy).
Depois do merge, a produção (Railway, que segue a `main`) aplica a migração sozinha no preDeploy. Ela está vazia hoje, então a primeira conta criada lá não herda nada.
