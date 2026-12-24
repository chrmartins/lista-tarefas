# Tela "Esqueci minha senha" e o link em /entrar

Card: TESTE-24
Base: dd4694407e0052d61aa565343eedc19caf6d10f8
Aprovação visual: sim
Depende de: 01-api

## Contexto

A pessoa que esqueceu a senha precisa de um caminho a partir de `/entrar`. Esta spec entrega a tela `/esqueci-senha`, que pede o e-mail e mostra sempre a mesma confirmação, e o link que leva a ela. Usa `POST /api/auth/esqueci-senha` da spec 01.

## O que muda

- Nova rota `/esqueci-senha` (domínio `conta`): cartão igual ao de `/entrar`, com um campo de e-mail, o botão "Enviar link" e o link "Voltar para entrar".
- Depois de enviar, o formulário dá lugar a uma mensagem fixa ("Se existir uma conta com esse e-mail, enviamos um link. Ele vale por 1 hora; veja também o spam.").
- Em `/entrar`, o link "Esqueci minha senha" entre o campo de senha e o botão (ou logo abaixo dele, como o desenho da repaginação mandar).
- `TELAS_DE_CONTA` e o proxy tratam `/esqueci-senha` e `/redefinir-senha` como telas de quem não entrou; `conta-api.ts` ganha `pedirRedefinicao`.

## Insumos

- nenhum — o card não traz desenho; seguir `/entrar` e o `DESIGN.md`.

## Mudanças sensíveis

- nenhuma.

## Fora do escopo

- A tela de redefinir (spec 03), reenviar o link com contagem regressiva, e a mensagem de "e-mail enviado" diferente quando a conta não existe.

## Critérios de aceite

- **CA-1** Dado `/entrar`, quando a pessoa olha o formulário, então existe o link "Esqueci minha senha" que leva a `/esqueci-senha`.
- **CA-2** Dado `/esqueci-senha`, quando a pessoa informa um e-mail válido e envia, então o botão fica desabilitado durante o pedido e, ao fim, aparece a mensagem fixa de confirmação no lugar do formulário.
- **CA-3** Dado um e-mail em formato inválido ou vazio, quando a pessoa envia, então o erro aparece embaixo do campo, ligado por `aria-describedby`, o foco vai ao campo e nenhum pedido sai.
- **CA-4** Dado que a API responde 429, quando a pessoa envia, então aparece "Muitas tentativas. Tente de novo em alguns minutos." no formulário, o que foi digitado fica e o botão volta a funcionar.
- **CA-5** Dado falha de rede ou 5xx, quando a pessoa envia, então aparece "Não foi possível enviar o link. Tente novamente." e o botão volta a funcionar.
- **CA-6** Dado quem já está logado, quando abre `/esqueci-senha`, então é levado à página inicial, como acontece com `/entrar`.
- **CA-7 (visual)** Dado `/esqueci-senha` no celular (375 px) e no desktop, quando a pessoa vê a tela em cada estado (inicial, enviando, confirmação, erro), então o cartão segue o de `/entrar` (largura 400 px, marca, título, campo, botão na largura toda) e os alvos de toque têm 44 px.

## Decisões do desenvolvedor

- A mensagem é a mesma exista a conta ou não (card).

## Decisões tomadas sem consulta

- Reaproveitar `CartaoDaConta`, `Campo`, `useEnvio` e `useVolta` do domínio `conta`, em vez de um formulário novo.
- O link "Esqueci minha senha" fica embaixo do campo de senha, alinhado à direita, em texto pequeno.
