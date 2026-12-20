# Contas na API: cadastro, login e sessão

Card: TESTE-20
Base: 976ed893268c523e8196a2d6fc7d0fdbd5cb3895

## Contexto

O Fluxo é de um dono só e está aberto na internet. Esta é a primeira de cinco specs: cria as contas e a sessão na API. As telas vêm na 02 e 03; o isolamento dos dados, na 04 e 05.

## O que muda

- Modelos `User` e `Session` (migração nova).
- `POST /api/auth/cadastro`, `POST /api/auth/entrar`, `POST /api/auth/sair`, `GET /api/auth/eu`. Cadastro, entrar e eu respondem sempre `{ id, nome, email, gratisAte }`; sair responde 204.
- Sessão em cookie `fluxo_sessao`; o banco guarda só o hash SHA-256 do token.
- Limite de tentativas em entrar e cadastrar; `helmet` na API.
- Tipos e esquemas zod em `@lista-tarefas/contracts`.

### Proteção contra CSRF

**Escritas com sessão:** o navegador não manda cookie `Lax` em POST, PATCH ou DELETE disparado por outro site, e toda escrita da API usa esses métodos (nenhum GET altera dados do usuário).

**Entrar e cadastrar:** não dependem do cookie, então o `Lax` não os protege: um formulário de outro site poderia pôr a vítima na conta do atacante. As duas rotas só aceitam `Content-Type: application/json` (415 para o resto), que um formulário não consegue mandar; um `fetch` de outro site com esse tipo para no preflight, porque a API não libera CORS. Ligar CORS exigiria rever isto.

**Limites:** subdomínios de `cmts.com.br` contam como o mesmo site. Todos são do dono; se algum passar a ser de terceiros, será preciso token ou conferência de `Origin`. O `sair` aceita formulário: de outro site o cookie não vai, a sessão continua no banco, mas o 401 manda apagar o cookie, o que pode deslogar a vítima.

## Fora do escopo

- Exigir sessão nas rotas de tarefas, mural e Kanban e separar os dados (specs 04 e 05); telas (02 e 03).
- Card da Stripe: assinatura de R$ 9,90/mês; o que acontece quando o mês grátis vence (bloquear ou modo leitura); webhook e portal do cliente.
- Login com Google, recuperar senha, confirmar e-mail, trocar senha, editar perfil, excluir conta (LGPD), administração, compartilhar projeto.

## Critérios de aceite

- **CA-1** Dado um corpo válido (nome, e-mail com maiúsculas e espaços nas pontas, senha), quando `POST /api/auth/cadastro`, então responde 201 com `id`, `nome` (sem espaços nas pontas), `email` (minúsculo e sem espaços) e `gratisAte` igual a 30 dias depois do `createdAt`, e o banco guarda a senha só como hash argon2id.
- **CA-2** Dado um cadastro ou login que deu certo, quando a resposta chega, então ela define o cookie `fluxo_sessao` com `HttpOnly`, `SameSite=Lax`, `Path=/` e validade de 30 dias (com `Secure` quando `NODE_ENV=production`), e o banco guarda o hash do token, nunca o token.
- **CA-3** Dado um nome vazio ou com mais de 60 caracteres, um e-mail inválido ou com mais de 254, ou uma senha com menos de 8 ou mais de 128, quando `POST /api/auth/cadastro`, então responde 400 com a mensagem do primeiro campo recusado (nome, e-mail, senha) e nenhuma conta é criada.
- **CA-4** Dado um e-mail já usado, também escrito com outra caixa ou com espaços, ou dois cadastros simultâneos com o mesmo e-mail, quando `POST /api/auth/cadastro`, então só existe uma conta e o pedido perdedor recebe 409 "Já existe uma conta com esse e-mail".
- **CA-5** Dada uma conta, quando `POST /api/auth/entrar` com a senha certa (e-mail em qualquer caixa), então responde 200 com uma sessão nova, e `GET /api/auth/eu` com o cookie devolve `id`, `nome`, `email` e `gratisAte`.
- **CA-6** Dado um e-mail que não existe, uma senha errada ou um corpo sem esses campos, quando `POST /api/auth/entrar`, então responde 401 "E-mail ou senha incorretos", com o mesmo corpo nos três casos, e a verificação da senha roda mesmo quando o e-mail não existe (acréscimo).
- **CA-7** Dada qualquer resposta ou registro de log da API, quando é produzido, então nem a senha nem o hash aparecem; as respostas trazem os cabeçalhos do `helmet`, e as de `/api/auth/*`, `Cache-Control: no-store` (cabeçalhos: acréscimo).
- **CA-8** Dada uma sessão ausente, inventada ou vencida, quando `GET /api/auth/eu`, então responde 401 e manda apagar o cookie; a vencida sai do banco, e as outras vencidas são apagadas no próximo cadastro ou login.
- **CA-9** Dada uma sessão válida cujo último uso tem mais de 1 hora, quando é usada, então o último uso e a validade (mais 30 dias) são gravados e o cookie é reenviado.
- **CA-10** Dada uma pessoa logada, quando `POST /api/auth/sair`, então responde 204, a sessão é apagada do banco, o cookie é apagado e o mesmo token passa a dar 401; sem sessão, responde 401.
- **CA-11** Dadas 10 tentativas de login erradas para o mesmo e-mail, ou vindas do mesmo IP, numa janela de 15 minutos contada da primeira, quando chega outra (mesmo com a senha certa), então responde 429 "Muitas tentativas. Tente de novo em alguns minutos." até a janela acabar, sem que as recusadas a estendam; um login certo fora do bloqueio zera a contagem do e-mail. No cadastro, o mesmo 429 vale depois de 10 tentativas válidas do mesmo IP em 1 hora.
- **CA-12** Dado um `X-Forwarded-For` com valores forjados no começo, quando o limite por IP conta, então vale só o último valor (o da borda): mudar o começo não escapa do 429, e dois pedidos com o mesmo começo e finais diferentes contam separados, também pelo endereço da web; sem o cabeçalho, vale o IP do socket.

## Decisões do desenvolvedor

- argon2id, sessão em cookie httpOnly guardada no banco, sessão de 30 dias renovada com o uso, `gratisAte` como único campo de cobrança (card).
- Limite de 10 em 15 minutos no login e 10 por hora por IP no cadastro (card).
- Aprovada com as respostas sugeridas (1 a 7) e dois ajustes; vale para as specs seguintes.
- "1. Durante o bloqueio do login, até a senha certa é recusada até acabar a janela de 15 min; login certo fora do bloqueio zera a contagem do e-mail." E-mail e IP contam separado.
- 2: no cadastro contam as contas criadas e os "e-mail já usado".
- 3: "Mostrar senha" também em `/entrar`.
- 4: menu da conta no rodapé, sempre à vista, abrindo para cima; "Sair" sem confirmação e sem desfazer.
- "5. Depois do vencimento, o menu mostra "Período grátis encerrado em dd/mm" em vez de "Grátis até" com data passada."
- 6: se a sessão vence durante uma edição, o texto não salvo se perde, sem aviso.
- 7: `/entrar` e `/cadastro` sem seletor de tema; vale o salvo ou o do sistema.
- "Sobre o IP: a API está atrás do Next (navegador → borda do Railway → Next → API pela rede interna). Leia o IP do X-Forwarded-For pegando o valor acrescentado pela borda do Railway (o último confiável, não o primeiro, que o cliente pode forjar), confirme que o rewrite do Next repassa esse cabeçalho, deixe essa leitura num ponto só e com teste, e registre a conferência em produção como passo manual. NODE_ENV=production já está definido na api do Railway."

## Decisões tomadas sem consulta

- `@node-rs/argon2` (binário pronto, sem script de instalação, que o pnpm 10 bloquearia).
- Limitador próprio em memória num provider, não o `@nestjs/throttler`: o card conta só tentativas erradas, e o throttler conta todas. Reinício ou deploy zera a contagem; há uma instância só.
- O login certo não zera o contador do IP.
- Leitura do IP numa função só (`ip-do-cliente.ts`): último valor do `X-Forwarded-For`; sem o cabeçalho, o socket. Zero saltos descartados pelo Next: medido com `next start`, o rewrite repassa o cabeçalho como recebeu, sem acrescentar nem criar (o `??=` de `base-server.js` não se aplica ao rewrite externo). `x-real-ip` não é lido.
- Que a borda do Railway acrescenta o IP do cliente no fim é suposição: a documentação pública só cita `X-Real-IP`. Daí o passo manual.
- Sessões vencidas: apagadas no cadastro e no login, sem job agendado.
- Login com e-mail inexistente verifica um hash falso: o tempo de resposta não revela se a conta existe.
- Sem `cookie-parser`: ler um cookie são poucas linhas.
- argon2id com os mínimos da OWASP (19 MiB, 2 passagens, 1 linha), não os padrões da biblioteca (4 MiB).
- A tentativa é contada antes de conferir a senha e devolvida se der certo ou se a falha for nossa (banco fora): pedidos em paralelo não passam do limite.
- Corpo que não é JSON nas rotas `/api/auth/*` recebe 400 com mensagem fixa: a do parser devolvia o trecho recebido, com a senha.
- Entrar e cadastrar exigem `application/json` (contra login CSRF); a recusa vem antes do limite, para outro site não gastar as tentativas da vítima.

## Passo manual depois do deploy

Conferir em `fluxo.cmts.com.br` que o último valor do `X-Forwarded-For` é o do cliente:

1. Errar o login 11 vezes, com um e-mail diferente e um `X-Forwarded-For` forjado diferente a cada vez: a 11ª tem de dar 429. Se não der, o cabeçalho forjado está valendo, ou a borda acrescenta endereços que variam.
2. Logo depois, errar uma vez de outra rede (celular no 4G): tem de dar 401. Se der 429, o último valor é de um proxy do Railway e todos dividem o contador; ajustar quantos saltos descartar em `ip-do-cliente.ts`.

A API continua sem domínio público. `NODE_ENV=production` já está definido nela.
