# Páginas protegidas, menu da conta e sair

Card: TESTE-20
Base: 976ed893268c523e8196a2d6fc7d0fdbd5cb3895
Aprovação visual: não

## Contexto

As telas de conta existem (spec 02). Agora o app só abre para quem entrou.

## O que muda

- `src/proxy.ts` (o antigo "middleware" nesta versão do Next): olha só se o cookie existe. Quem garante o acesso é a API.
- Um cliente de fetch único (`lib/api-fetch.ts`) que trata o 401.
- Menu da conta no rodapé da barra lateral e da gaveta.
- Os testes de tela existentes passam a entrar com uma conta.

## Fora do escopo

Exigir sessão nas rotas de dados e separar os dados (specs 04 e 05). Guardar o que estava sendo digitado quando a sessão vence.

## Critérios de aceite

- **CA-1** Dado alguém sem sessão, quando abre `/`, `/tarefas`, `/mural`, `/kanban` ou `/kanban/<id>`, então vai para `/entrar`, que lembra a página pedida.
- **CA-2** Dado que veio de uma página protegida, quando entra ou cria a conta (mesmo trocando entre as duas telas pelos links), então volta à página pedida.
- **CA-3** Dado um destino de volta que não é caminho interno (endereço completo, `//host`, `/\host`, com tabulação ou quebra de linha, ou as próprias `/entrar` e `/cadastro`), quando a pessoa entra, então vai para `/tarefas`.
- **CA-4** Dada uma pessoa logada, quando abre `/entrar` ou `/cadastro`, então vai para `/tarefas`.
- **CA-5** Dada uma sessão que vence no meio do uso, quando qualquer chamada da API (menos a de entrar) recebe 401, então a tela vai uma vez só para `/entrar`, lembrando a página atual, sem tela quebrada.
- **CA-6** Dado um cookie de sessão que já não vale, quando a pessoa abre o app ou `/entrar`, então termina no formulário de entrar, sem ficar redirecionando em círculo (acréscimo).
- **CA-7** Dada uma pessoa logada, quando recarrega a página, então continua logada.
- **CA-8** Dada uma pessoa logada, quando olha o rodapé da barra lateral (ou da gaveta no celular), então vê o nome; o botão abre um menu inteiro dentro da janela, com "Sair" e um texto só informativo: "Grátis até dd/mm" até o instante de `gratisAte` e "Período grátis encerrado em dd/mm" depois dele.
- **CA-9** Dado o menu da conta, quando a pessoa aciona "Sair", então a sessão é encerrada no servidor, ela vai para `/entrar` e o botão voltar do navegador não mostra os dados.
- **CA-10** Dado que "Sair" está em andamento ou falha (rede ou 5xx), quando isso acontece, então o item fica desabilitado enquanto envia e, na falha, a pessoa continua no app com "Não foi possível sair. Tente novamente." (acréscimo)
- **CA-11** Dado que `GET /api/auth/eu` ainda não respondeu ou falhou sem ser 401, quando o app está aberto, então o rodapé mostra "Conta" com "Sair" disponível, sem data (acréscimo).
- **CA-12** Dado o menu da conta nos dois temas, quando abre, então segue os tokens atuais, com a data em `--color-muted` (visual)

## Decisões do desenvolvedor

- Nome no rodapé da barra com menu "Grátis até dd/mm" e "Sair"; 401 tratado num ponto só; proteção da tela é conveniência (card).
- Menu sempre à vista, abrindo para cima; "Sair" sem confirmação e sem desfazer; texto não salvo se perde quando a sessão vence (ver 01, respostas 4 e 6).
- "5. Depois do vencimento, o menu mostra "Período grátis encerrado em dd/mm" em vez de "Grátis até" com data passada."

## Decisões tomadas sem consulta

- "Sair" tem um caminho só (o menu).
- O 401 da API apaga o cookie (CA-8 da spec 01): é o que evita o círculo entre o proxy e o app sem o proxy consultar o banco.
- Sair usa `location.replace('/entrar')` e a página restaurada pelo cache de voltar/avançar recarrega.
- O destino vai em `?volta=`.
- A data aparece no fuso do navegador, e é o relógio dele que escolhe o texto (só informa; ninguém é bloqueado).
- Regra permanente: nenhum arquivo de `domains/` chama `fetch` direto.
- O painel do menu da conta é absoluto e abre para cima, na largura do botão, em vez de `floating`: na gaveta (com `transform`) o `position: fixed` sairia do lugar.
- Esc num menu dentro da gaveta fecha só o menu: o `MenuButton` marca o Esc como usado e a gaveta o ignora.
- Com 401 a chamada nunca responde a quem pediu (a página já está saindo), para não piscar erro; isso vale também para o "Sair".
- O rodapé fez o `app-shell` carregar o `conta.css` antes do `todos.css`: as regras do botão de entrar ganharam especificidade para o `.add-button` não vencer.
- Testes e2e antigos: só o preparo mudou (`test` de `conta.js`, com uma conta por teste).

## Direção visual

- **Referências:** nenhuma; mantém o atual.
- **Layout:** botão fantasma na largura da barra, colado no rodapé, com o nome (cortado com reticências) e a seta; o painel do `MenuButton` abre para cima (`floating`). Igual na gaveta do celular, com 44 px no toque.
- **Tokens e temas:** os atuais, claro e escuro.
