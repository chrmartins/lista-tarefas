# Telas de cadastro e de entrada

Card: TESTE-20
Base: 976ed893268c523e8196a2d6fc7d0fdbd5cb3895
Aprovação visual: não

## Contexto

Com a API de contas pronta (spec 01), a pessoa precisa das telas para criar a conta e entrar.

## O que muda

- Páginas `/cadastro` e `/entrar`, sem cabeçalho nem barra lateral.
- Domínio `domains/conta/` com os dois formulários.
- Regras de login e conta no `DESIGN.md`.

## Fora do escopo

Proteção das páginas, volta à página pedida, redirecionar quem já está logado, menu da conta e sair (spec 03).

## Critérios de aceite

- **CA-1** Dado `/cadastro`, quando a página abre, então mostra a marca Fluxo, os campos Nome, E-mail e Senha, o botão "Criar conta", o texto "Grátis por 30 dias. Depois, R$ 9,90 por mês." abaixo dele e o link "Já tenho conta" para `/entrar`, sem a barra lateral nem o cabeçalho do app.
- **CA-2** Dado um cadastro válido, quando a pessoa envia (botão ou Enter), então entra já logada e vai para `/tarefas`.
- **CA-3** Dado um campo inválido, quando a pessoa envia, então o erro aparece junto do campo ("Informe seu nome", "E-mail inválido", "A senha precisa ter pelo menos 8 caracteres"; nos máximos, "O nome pode ter no máximo 60 caracteres" e "A senha pode ter no máximo 128 caracteres"), o campo fica ligado à mensagem, o foco vai ao primeiro campo inválido e nenhum pedido é feito.
- **CA-4** Dado um e-mail já usado, quando a pessoa envia o cadastro, então o campo E-mail mostra "Já existe uma conta com esse e-mail" com um link para `/entrar`.
- **CA-5** Dado o campo Senha em `/cadastro` ou `/entrar` quando a pessoa aciona "Mostrar senha", então o texto fica visível e o botão vira "Ocultar senha", sem enviar o formulário.
- **CA-6** Dado um envio em andamento, quando a pessoa clica de novo ou aperta Enter, então o botão está desabilitado e só um pedido é feito.
- **CA-7** Dado `/entrar` (campos E-mail e Senha, botão "Entrar", link "Criar conta"), quando a pessoa envia a combinação certa, então vai para `/tarefas`.
- **CA-8** Dado `/entrar`, quando a API responde 401, então aparece "E-mail ou senha incorretos" no formulário, sem apontar o campo, e o e-mail digitado continua lá.
- **CA-9** Dado qualquer um dos dois formulários, quando a API responde 429, então aparece "Muitas tentativas. Tente de novo em alguns minutos."
- **CA-10** Dado API fora, erro de rede ou 5xx, quando a pessoa envia, então aparece "Não foi possível criar a conta. Tente novamente." ou "Não foi possível entrar. Tente novamente.", os campos continuam preenchidos e o botão volta a funcionar (acréscimo).
- **CA-11** Dado um celular de 375 px, quando a pessoa abre e usa as duas telas, então tudo cabe sem rolagem lateral e o cadastro se completa.
- **CA-12** Dado qualquer tema, quando as telas abrem, então o cartão fica centralizado, com os tokens e componentes atuais, conforme a Direção visual (visual)

## Decisões do desenvolvedor

- Cartão centralizado com a marca, fora do layout com barra lateral, nos tokens e componentes atuais (card).
- "Mostrar senha" também em `/entrar`; as duas telas sem seletor de tema, valendo o salvo ou o do sistema (ver 01, respostas 3 e 7).

## Decisões tomadas sem consulta

- Validação no envio, com os esquemas dos contracts (os mesmos do servidor); sem `maxLength` nos campos, para a mensagem aparecer em vez de cortar o texto.
- `/entrar` com campo vazio: "E-mail inválido" e "Informe sua senha".
- Sucesso navega com carga completa da página (`location.assign`), para não sobrar cache de outra sessão.
- Sem o estado da API nas duas telas.
- O `AppShell` decide pelo caminho não desenhar a moldura, sem mover as páginas atuais.
- O botão de envio só habilita depois que a página está pronta (sem mudar de aparência) e o formulário é `method="post"`: a senha nunca vai parar no endereço.
- Página restaurada pelo "voltar" depois de um envio certo libera o botão.
- CA-11 e a aparência do botão enviando (contraste, nos dois temas) são provados em `layout-conta.spec.ts`, fora da jornada.

## Direção visual

- **Referências:** nenhuma; mantém o atual.
- **Tokens:** os atuais (`--color-backdrop` no fundo, `--color-surface` no cartão, `--color-ink`, `--color-muted` no texto de preço, `--color-line` nos campos, `--color-danger` nos erros, `--color-focus` no foco). Nenhuma cor nova.
- **Layout:** de cima para baixo, marca, título ("Criar conta" ou "Entrar"), campos com rótulo visível em cima e erro embaixo, botão principal na largura toda, texto de preço (só no cadastro) e link. Cartão de até 400 px, centralizado; no celular ocupa a largura com margem. "Mostrar senha" é um botão de ícone (olho) dentro do campo, à direita, sempre à vista, com 44 px no toque.
- **Temas:** claro e escuro.
