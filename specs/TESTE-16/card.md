# TESTE-16 Kanban: um quadro com raias editáveis, num layout com cabeçalho e barra lateral

## Contexto
Hoje o app é uma página só, a agenda de tarefas. A TESTE-15 separou o código em domínios (domains/todos) para receber um segundo domínio. Este card cria esse segundo domínio, o Kanban, e o layout que serve aos dois: cabeçalho, barra lateral e área central.

O Kanban é separado das tarefas da agenda: tem quadro, raias e cartões próprios, no banco e na API. Nada da agenda muda de comportamento.

## O que queremos

### Layout
- Cabeçalho com o nome do app e o indicador da API que já existe.
- Barra lateral com dois itens: "Tarefas" (a agenda de hoje) e "Kanban". O item da página atual fica marcado, com aria-current="page".
- Área central com o conteúdo da página.
- Cada página tem um endereço próprio: /tarefas e /kanban. A raiz / leva para /tarefas. Recarregar a página mantém o endereço.
- No celular, a barra lateral vira uma gaveta: um botão no cabeçalho a abre, o Esc e um toque fora a fecham, e o foco volta ao botão. No desktop, ela fica sempre visível.

### Quadro
- Existe um quadro só. Na primeira vez, ele já vem com três raias: "A fazer", "Fazendo" e "Feito".
- As raias ficam lado a lado. No celular, o quadro rola na horizontal, raia a raia, sem a página inteira rolar de lado.
- Cada raia mostra o nome, a quantidade de cartões e os cartões, na ordem.
- Estados da tela: carregando, erro ao carregar (com "Tentar de novo") e raia sem cartões (com um texto curto).

### Raias (editáveis)
- Criar raia, no fim do quadro: nome de 1 a 50 caracteres, sem espaços nas pontas, até 10 raias. Na 10ª, o botão de criar fica desabilitado, com o motivo.
- Renomear raia, com as mesmas regras.
- Mudar a ordem das raias: "Mover para a esquerda" e "Mover para a direita" no menu da raia.
- Apagar raia:
  - sem cartões: apaga depois de uma confirmação;
  - com cartões: a confirmação diz quantos cartões há e oferece mover todos para outra raia antes de apagar. Não existe apagar raia junto com os cartões.
- O quadro nunca fica sem raias: a última não pode ser apagada.

### Cartões
- Cada raia tem um botão "Novo cartão". Ele abre a tela do cartão (um diálogo) em branco, para preencher o título (1 a 200 caracteres) e a descrição (opcional, até 50.000, as mesmas regras de texto das tarefas). "Salvar" cria o cartão no fim daquela raia. "Cancelar", o Esc e o clique fora fecham sem criar nada; se algo já foi digitado, perguntam antes de descartar. O foco começa no título e, ao fechar, volta ao botão.
- Clicar num cartão abre a mesma tela, já preenchida, para ler e editar. Dali também dá para excluir o cartão, com confirmação.
- Arrastar cartões é o jeito principal de mover: com o mouse e com o toque, para outra raia ou para outra posição na mesma raia. Enquanto arrasta, aparece onde o cartão vai cair. Soltar fora de uma raia devolve o cartão ao lugar. No toque, o arrasto não pode atrapalhar a rolagem horizontal do quadro. O arrasto da agenda serve de referência.
- Sem arrastar, para teclado e leitor de tela, o menu do cartão tem "Mover para…" a raia (o cartão entra no fim), "Subir" e "Descer".
- Depois de mover, a ordem continua igual ao recarregar a página.

## Regras
- O servidor é a fonte da verdade: ele valida os limites (nome, título, descrição, número de raias), gera ids e posições e recusa um id que não existe (404).
- Mover um cartão ou uma raia é uma operação só no servidor, numa transação. Nunca fica com duas posições iguais nem com buracos que mudem a ordem. Dois movimentos seguidos e rápidos terminam na ordem do último.
- Na tela, as ações são otimistas, como já é na agenda. Se o servidor recusar, o estado volta e aparece uma mensagem visível.
- Contratos novos em @lista-tarefas/contracts, com validação em runtime na API.
- Migração Prisma nova, sem mexer na tabela Todo.

## Código
- Domínio novo em apps/web/src/domains/kanban/, com index.ts e kanban.css, que começa com @reference "tailwindcss/theme.css";.
- O que os dois domínios usarem sai do todos.css e vai para o global ou para components/: o menu (.menu*), .icon-button, os estados vazio e carregando, e o que mais o Kanban reaproveitar. A ordem da cascata tem de continuar a mesma. Meça a agenda contra a base deste card: ela não pode mudar.
- O arrasto da agenda (domains/todos/arrastar) não é importado pelo Kanban. Se a mesma lógica servir aos dois, ela sobe para lib/ ou components/, sem mudar o comportamento da agenda.
- API em módulo Nest próprio (apps/api/src/kanban), com testes HTTP.
- O layout fica em app/ (layout e rotas). Domínio não importa de outro domínio, a não ser pelo index.ts.

## Fora do escopo
- Mais de um quadro, compartilhar o quadro, usuários e permissões.
- Ligar cartão e tarefa da agenda (converter um no outro, prazo ou importância no cartão).
- Arrastar raias, desfazer exclusão de cartão ou raia, busca no quadro, limite de cartões por raia.

## Aprovação visual
Sim. Pare depois da primeira spec com tela, para eu conferir o layout no localhost, e de novo na spec do quadro.
