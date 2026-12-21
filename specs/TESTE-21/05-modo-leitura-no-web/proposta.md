# Modo leitura no web

Card: TESTE-21
Base: 73c09c39c8f057ca62c1f0d9d13104f04b25b49c
Aprovação visual: não

## Contexto

Quem está em `leitura` vê tudo o que é seu, entende por que não edita e tem o botão para assinar.

## O que muda

- Aviso fixo no topo do conteúdo, hook `useModoLeitura` em `domains/conta`, controles de escrita de Tarefas, Mural e Kanban travados.
- 402 tratado em `lib/api-fetch.ts`.

## Fora do escopo

- Ver 01 e 04.

## Critérios de aceite

- **CA-1** Dado uma conta em `leitura`, quando abre Tarefas, Mural ou Kanban, então vê no topo do conteúdo "Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar." (ou, com assinatura encerrada, "Sua assinatura acabou. ...") com "Assinar por R$ 9,90/mês", que leva ao checkout; nas outras situações o aviso não aparece
- **CA-2** Dado `leitura`, quando usa Tarefas (Dia, Semana, detalhes), então o campo de nova tarefa, data, importância, Adicionar, caixas de concluir e seletores das linhas ficam desabilitados, lixeira e "Editar" não aparecem e nada se arrasta; trocar de dia, visão, filtros e busca funciona
- **CA-3** Dado `leitura`, quando usa o Mural, então "Novo recado" fica desabilitado, ⋯ e alça não aparecem, nada se arrasta, e clicar num recado mostra o texto inteiro só para leitura
- **CA-4** Dado `leitura`, quando usa o Kanban, então "Nova raia", "Novo cartão" e "Novo projeto" (lista e estado vazio) ficam desabilitados, os ⋯ de cartão, raia e projeto e a lixeira do projeto não aparecem, nada se arrasta, e o cartão abre só para leitura (sem Salvar nem Excluir)
- **CA-5** Dado uma tela que ainda permite editar (a conta venceu com ela aberta), quando uma escrita recebe 402 em tarefas, mural ou kanban, então a mudança otimista é desfeita, a mensagem contém "Assine para voltar a editar" (nunca o erro genérico) e o aviso e as travas aparecem sem recarregar
- **CA-6** Dado uma conta que era `leitura` e voltou a ter acesso, quando troca de página ou `eu` é lido de novo, então o aviso some e os controles voltam, sem sair e entrar
- **CA-7** Dado um celular de 375 px em `leitura`, quando abre as três páginas, então o aviso cabe sem rolagem lateral, o botão fica inteiro à vista e as tarefas que já existiam aparecem
- **CA-8** Dado o aviso e os controles travados nos dois temas, quando vistos, então o aviso se destaca sem parecer erro e o desabilitado parece desabilitado (visual)

## Decisões do desenvolvedor

- Desabilitar ou esconder, texto do aviso sem assinatura e um ponto só para o 402 (card).
- O que desabilita e o que esconde, leitura de cartão e recado, texto e preço do aviso e aviso preso ao rolar: aprovados (ver 01).

## Decisões tomadas sem consulta

- Regra: o que mostra estado ou cria fica à vista e desabilitado; o que só age (⋯, lixeira, Editar, alça) some.
- `useModoLeitura` só lê o cache de `eu` (`enabled: false`); quem busca é o menu da conta. Sem isso os testes atuais que contam `fetch` quebrariam. Enquanto `eu` não responde, nada é travado (a API barra).
- Recado em leitura abre num diálogo "Recado" (texto inteiro, "Fechar"); cartão abre o diálogo de sempre com campos `readOnly` e sem Salvar/Excluir/Cancelar (o ✕ fecha).
- O desabilitado em leitura vem de uma regra no `conta.css` (`.app-shell[data-leitura] :disabled`), sem `opacity`; "Adicionar" e "Novo projeto" (bloco de destaque) trocam o fundo por `--color-surface` para o texto `--color-muted` ter contraste.
- `layout-formularios.spec.ts` (existente) leu a data de hoje antes da hidratação e falhou (400) na suíte inteira com o build novo; só passou a esperar a data existir, sem mudar nenhuma expectativa. O mesmo cuidado nos e2e novos.
- `lib/api-fetch.ts` avisa o 402 por um ouvinte (lib não importa domínio) e entrega a resposta a quem pediu, que já desfaz e mostra a mensagem do servidor.

## Direção visual

- **Referências:** nenhuma; mantém o atual, dois temas.
- **Aviso:** primeira coisa do `main`, preso (`sticky`) logo abaixo do cabeçalho, fundo `--color-surface`, texto `--color-ink`, raio 6 px, sem vermelho; texto à esquerda e botão no bloco `--color-primary` à direita; no celular o botão desce, na largura toda.
- **Travados:** o padrão já existente (`--color-muted`, sem `opacity`), contraste de pelo menos 3:1.
