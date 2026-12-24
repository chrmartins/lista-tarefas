## Commit

feat(auth): recuperação de senha por e-mail (TESTE-24)

Pedido de link por e-mail (1 hora, uso único, só o hash no banco, resposta igual com ou sem conta),
redefinição que encerra as sessões, e as telas /esqueci-senha e /redefinir-senha.

## PR

TESTE-24: recuperação de senha por e-mail

### O que muda

- API: `POST /api/auth/esqueci-senha` (sempre 204; se a conta existe, envia o link pelo Resend em segundo plano) e `POST /api/auth/redefinir-senha` (troca a senha com argon2, consome o token e encerra todas as sessões da conta). Os dois são públicos e funcionam em modo leitura.
- Tabela `PasswordResetToken` (só o SHA-256 do token; um link por conta; vale 1 hora) e a migração dela. Limite de 10 pedidos por hora, por e-mail e por IP.
- Telas `/esqueci-senha` (confirmação fixa, igual exista a conta ou não) e `/redefinir-senha` (duas senhas; o token sai do endereço ao carregar; `referrer: no-referrer`), com o link "Esqueci minha senha" em `/entrar` e o aviso "Senha alterada" depois.
- Contratos: schemas e mensagem novos em `packages/contracts`.

### Provas

Provas: 23 de 23 critérios provados, 2 visuais para conferir (25 no total).
Tabelas em specs/TESTE-24/01-api, 02-esqueci-senha e 03-redefinir-senha (`evidencias.md`). O envio é sempre falso nos testes: a entrega real do e-mail foi vista à mão no dev (chegou, mas ainda sem a tela de redefinir).

### Suítes

- Rodaram: tipos (contracts e api), tipos-web, lint (contracts, api e web), testes (contracts 65, web 725, api 333, esta duas vezes)
- Não rodaram: nenhuma. O fluxo não roda `pnpm build` nem Playwright/e2e (decisão do `specs/sdd.json`).

### Conferir na tela

- `/esqueci-senha` e `/redefinir-senha` no celular (375 px) e no desktop, em cada estado (inicial, enviando, confirmação ou erro, link inválido): o cartão segue o de `/entrar` e os alvos de toque têm 44 px.
- O link "Esqueci minha senha" em `/entrar` (posição e espaçamento foram decisão minha, sem desenho).
- Fluxo completo: pedir o link, abrir o e-mail, trocar a senha, ver o aviso em `/entrar` e entrar com a nova senha.

### Depois do merge

- Migração: `pnpm --filter @lista-tarefas/api exec prisma migrate deploy` (cria a tabela `PasswordResetToken`; nada existente é alterado). Sem ela, o pedido de link de quem tem conta responde 500.
- Variáveis de ambiente: `APP_URL` precisa estar definida no deploy (monta o link do e-mail; sem ela a API responde 204 e não envia nada, só avisa no log). Continuam valendo `RESEND_API_KEY` e `EMAIL_FROM` do TESTE-23; em produção `EMAIL_FROM` precisa ser de um domínio verificado no Resend (o remetente de teste só entrega ao dono da conta).
- Deploy: API antes do front (o front chama as rotas novas).

### Decisões

- O pedido não espera o e-mail sair: esperar o Resend só para quem tem conta revelaria, pelo tempo da resposta, quais e-mails existem.
- Cada pedido conta no limite, inclusive o de e-mail inexistente, para o limite também barrar envio em massa.
- Foi preciso acrescentar as duas rotas novas à lista de rotas públicas do teste `tarefas-por-conta.e2e-spec.ts` (a trava do TESTE-20).
- Depois de redefinir a pessoa volta ao login (não entra sozinha), com o aviso por `?senha=redefinida`.

### Para depois

- E-mail de aviso "sua senha foi alterada", limpeza de tokens vencidos em segundo plano e limite por IP na redefinição (hoje o token de 256 bits dispensa).
- Entrega real do e-mail em produção depende de um domínio próprio verificado no Resend.
