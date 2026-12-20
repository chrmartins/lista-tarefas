## Commit

```
feat(conta): contas de usuário, com sessão e dados por conta (TESTE-20)

Cadastro e entrada por e-mail e senha (argon2id), com sessão de 30 dias em cookie httpOnly guardada no banco.
Tarefas, recados do mural e projetos do Kanban passam a pertencer a uma conta; o de outra conta responde 404.
A primeira conta criada herda os dados sem dono; limite de tentativas por e-mail e por IP.
```

Fora do commit: `.vscode/` (não rastreado).

## PR

Contas de usuário: cadastro, sessão e dados por conta (TESTE-20)

**O que muda**
- Cadastro e entrada com e-mail e senha; sessão de 30 dias em cookie httpOnly. O banco guarda só o hash do token, e sair apaga a sessão.
- Tarefas, recados do mural e projetos do Kanban pertencem a uma conta. Cada conta lista, cria, edita, move e exclui só o que é dela; o recurso de outra responde 404, como um id inexistente.
- Limite de tentativas: 10 erros por e-mail ou por IP em 15 min dão 429, inclusive para a senha certa durante o bloqueio. Cadastro: 10 contas por hora por IP.
- A primeira conta criada herda o que estava sem dono (o banco do dono), na mesma transação do cadastro.
- Menu da conta mostra "Grátis até dd/mm" (e "Período grátis encerrado em dd/mm" depois do vencimento). Só grava e mostra a data: ninguém é bloqueado; cobrança fica para o card da Stripe.

**Provas**
- 90 linhas de prova para 52 critérios não visuais: tabelas em `specs/TESTE-20/0*/evidencias.md`.
- Não provado: a suíte não foi rodada de novo na revisão (leitura de código); rodar `pnpm test` e `pnpm test:e2e` antes do merge. Argon2 no Linux do Railway não medido. Login com conta real pela tela só com API simulada (CA-7 da spec 02). Volta pelo cache do navegador só em componente.

**Conferir na tela** (localhost, tema claro e escuro, desktop e celular)
- `/cadastro` e `/entrar`: cartão centrado, sem cabeçalho nem barra lateral (spec 02, CA-12).
- `/tarefas`: nome da conta no rodapé da barra; no celular, na gaveta (spec 03, CA-12).

**Antes de subir**
- Migrações novas (`20261219000000_contas`, `_todo_user`, `_mural_kanban_user`): o preDeploy do Railway aplica. Produção está vazia hoje.
- Logo após o deploy, cadastre a conta do dono: a primeira conta herda o que está sem dono.
- Conferir o `X-Forwarded-For` na borda do Railway, como no passo da proposta da spec 01. Não foi visto em produção.
- Cookie `Secure` depende de `NODE_ENV=production` na api (já definido no Railway).
- Dev local: `pnpm --filter @lista-tarefas/api exec prisma generate && pnpm dev` (o dev aplica as migrações, mas não regenera o cliente).

**Decisões**
- `userId` opcional agora: o banco do dono tem linhas e nenhuma conta. `NOT NULL` fica para card futuro.
- Recurso de outra conta responde 404, não 403, para não revelar que existe.
- Sessão em cookie guardada no banco, não em token sem estado: sair e expirar precisam apagar no servidor.

**Para depois**
- Sair não exige JSON: outro site pode apagar o cookie (desloga, sem acesso a dados). Pendência registrada pelo dono.
- Campos das telas de conta ganham 16 px em toque pela regra de `domains/todos/todos.css`; mover para `globals.css` ou `components/` (ver `specs/aprendizados.md`).
