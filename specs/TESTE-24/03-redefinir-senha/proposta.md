# Tela "Redefinir senha" com o token do e-mail

Card: TESTE-24
Base: dd4694407e0052d61aa565343eedc19caf6d10f8
Aprovação visual: sim
Depende de: 01-api, 02-esqueci-senha

## Contexto

O link do e-mail leva a `/redefinir-senha?token=…`. Esta spec entrega a tela que pede a senha nova e chama `POST /api/auth/redefinir-senha` da spec 01.

## O que muda

- Nova rota `/redefinir-senha` (domínio `conta`): cartão com "Nova senha" e "Repita a nova senha" (cada uma com o botão "mostrar senha" do cadastro) e o botão "Salvar nova senha".
- Sem `?token=` na URL, a tela mostra "Este link não vale mais" e o link "Pedir um novo link" para `/esqueci-senha`, sem formulário.
- Com sucesso a pessoa vai a `/entrar?senha=redefinida`, onde aparece o aviso "Senha alterada. Entre com a nova senha."; o parâmetro some do endereço depois de mostrado.
- `conta-api.ts` ganha `redefinirSenha`; o token sai do endereço (`history.replaceState`) assim que a tela lê.

## Insumos

- nenhum — seguir `/cadastro` (campo de senha) e o `DESIGN.md`.

## Mudanças sensíveis

- nenhuma.

## Fora do escopo

- Entrar automaticamente depois de trocar a senha, medidor de força de senha, regras de senha além das do cadastro.

## Critérios de aceite

- **CA-1** Dado `/redefinir-senha?token=abc`, quando a pessoa digita a mesma senha válida nos dois campos e envia, então a tela chama a API com o token e a senha e leva a `/entrar` com o aviso de senha alterada.
- **CA-2** Dado senhas diferentes, curta ou longa demais, quando a pessoa envia, então o erro aparece embaixo do campo certo (mesmas mensagens do cadastro; "As senhas não conferem" no segundo), o foco vai ao primeiro campo recusado e nenhum pedido sai.
- **CA-3** Dado que a API responde 400, quando a pessoa envia, então aparece "Este link não vale mais. Peça um novo." com o link para `/esqueci-senha`, e o que foi digitado fica.
- **CA-4** Dado 429, falha de rede ou 5xx, quando a pessoa envia, então aparece a mensagem de limite (429) ou "Não foi possível redefinir a senha. Tente novamente.", e o botão volta a funcionar.
- **CA-5** Dado `/redefinir-senha` sem `token`, quando a tela abre, então mostra o estado de link inválido, sem formulário e sem chamar a API.
- **CA-6** Dado a tela aberta com token, quando ela carrega, então o token não fica mais no endereço do navegador (nem em `Referer` de links da página).
- **CA-7** Dado quem já está logado, quando abre `/redefinir-senha`, então é levado à página inicial.
- **CA-8 (visual)** Dado `/redefinir-senha` no celular (375 px) e no desktop, quando a pessoa vê cada estado (formulário, enviando, erro de campo, link inválido), então o cartão segue o do cadastro e os alvos de toque têm 44 px.

## Decisões do desenvolvedor

- Depois de redefinir, a pessoa volta ao login (card).

## Decisões tomadas sem consulta

- Aviso de sucesso em `/entrar` por `?senha=redefinida`, sem estado global, para sobreviver ao recarregamento do redirecionamento.
- A página declara `referrer: 'no-referrer'` (metadata do Next) além do `replaceState`: até o JavaScript rodar, o endereço com o token não vai como `Referer` a nada que a página carregue.
- `useEnvio` ganhou o parâmetro `destino` (para onde ir quando dá certo, no lugar do `?volta=`) e o hook `useParametroUnico` lê e tira um parâmetro do endereço uma vez só, também no modo estrito do React.
