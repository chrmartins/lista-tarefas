TESTE-24
Recuperação de senha por e-mail

Contexto: quem esquece a senha hoje não tem como entrar de novo. Com o envio de e-mail do TESTE-23 pronto, a pessoa pede um link de redefinição por e-mail e define uma senha nova. A conta é do modelo User (e-mail único, senhaHash com argon2, sessões em cookie).

Fluxo:
1. Na tela /entrar, um link "Esqueci minha senha" leva a /esqueci-senha, onde a pessoa informa o e-mail.
2. A API sempre responde igual, exista a conta ou não (não revelar quais e-mails estão cadastrados). Se a conta existe, envia um e-mail com um link para /redefinir-senha?token=...
3. Em /redefinir-senha a pessoa digita a senha nova (duas vezes) e, se o link ainda vale, a senha é trocada e ela é levada a /entrar com um aviso de sucesso.

Regras:
- O token é aleatório, guardado só como hash (como já é feito com o token de sessão), vale 1 hora e serve uma única vez.
- Pedir um link novo invalida o anterior da mesma conta.
- Trocar a senha encerra todas as sessões ativas daquela conta.
- A senha nova segue a mesma regra de tamanho do cadastro (schema em packages/contracts) e é gravada com os mesmos parâmetros do argon2.
- O pedido de link tem limite por e-mail e por IP, usando o limitador que já existe em apps/api/src/auth/limitador.ts.
- O e-mail é enviado pelo módulo do TESTE-23. Se o envio falhar, a resposta ao usuário continua igual (nada de revelar o erro), e o erro vai ao log sem token nem endereço.
- O link do e-mail usa APP_URL (já existe no .env.example).

Critérios que quero ver provados (o planejador completa e corrige):
- Pedido com e-mail cadastrado e com e-mail inexistente devolvem a mesma resposta; só o cadastrado dispara e-mail.
- O e-mail contém o link com o token, e o banco guarda apenas o hash.
- Token expirado, já usado, inválido ou de um pedido anterior substituído é recusado com a mesma mensagem genérica.
- Redefinir com sucesso troca a senha, invalida o token e encerra as sessões antigas; a senha antiga deixa de entrar e a nova entra.
- Senha nova fora da regra é recusada sem gastar o token.
- Excesso de pedidos responde 429.
- Telas /esqueci-senha e /redefinir-senha, com estados de carregando, erro (rede, token inválido, limite) e sucesso; link "Esqueci minha senha" em /entrar.

Fora de escopo: confirmação de e-mail no cadastro, "lembrar de mim", troca de senha com a pessoa já logada, autenticação em dois fatores, e-mail de aviso "sua senha foi alterada" (fica como sugestão para depois).

Mudanças sensíveis esperadas (me pergunte antes): migração nova para a tabela de tokens de redefinição. Não deve precisar de dependência nova; se precisar, pergunte.

Insumos: nenhum desenho. Siga o visual das telas /entrar e /cadastro e o DESIGN.md. Texto do e-mail em português, simples, com o link e o aviso de validade.
