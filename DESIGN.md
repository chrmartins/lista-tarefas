# Regras de design

Regras visuais e de interação da lista de tarefas, cada uma com o motivo. Leia antes de criar ou mudar UI em `apps/web`. Os tokens e o CSS compartilhado entre domínios (botão de ícone, estados vazio e carregando) ficam em `apps/web/src/app/globals.css`; o CSS de um componente, ao lado dele (`components/menu-button.css` e `components/estado-de-erro.css`, com `.load-error` e `.update-error`, também com `@reference`; o segundo é importado por `components/ui/alert.tsx` depois do `todos.css`, e a ordem de import importa por causa do `.todo-error`); as regras das tarefas, em `apps/web/src/domains/todos/todos.css` (todo CSS de domínio começa com `@reference "tailwindcss/theme.css";`, senão o Tailwind não o processa e as alternativas `@supports` de `color-mix` somem do build).

Origem de cada regra (no comentário abaixo dela):

- **dono**: decisão do dono do projeto.
- **dono, 2026-12-04**: pedido do dono depois de ver a primeira revisão ("muito poluído, com muitos botões, queria algo mais clean"), com a escolha de reestruturar a tela. O dono aprovou as telas do visual limpo em 2026-12-04.
- **revisão 2026-12**: aplicada na revisão de design com as skills `break-ui`, `mobile-native` e `apple-design` (emilkowalski/skills). O motivo dessas é *inferido* da auditoria e precisa da confirmação do dono antes de virar regra fixa.

A raiz usa `font-size: 80%`, então `1rem = 12,8 px`. Converta antes de comparar com valores em px.

## Princípio: visual limpo

- **Mostre só o que se usa a toda hora; o resto fica a um clique, em menus. Prefira controle fantasma (sem borda nem fundo) quando o texto já diz o que é; borda e fundo ficam para campos e para o que precisa de destaque.**
  Por quê: o dono achou a tela poluída, com botões demais.
  <!-- dono, 2026-12-04: "estou achando muito poluído, com muitos botões, queria algo mais clean" -->
- **Barra: Dia/Semana/Mês num controle segmentado (um trilho sem borda, só o fundo `--color-surface`; o selecionado no bloco de destaque `--color-primary`); à direita, dois menus fantasmas: "Dezembro 2026" (mês e ano) e "Filtros" (status e importância). Os filtros não ficam soltos na barra.**
  Por quê: eram oito controles na barra; agora são três à vista.
  <!-- dono, 2026-12-04: escolheu "Reestruturar" -->
- **Busca: o campo "Buscar tarefas" fica sempre à vista na barra, fantasma (sem borda até o foco), logo depois do "Filtros" no HTML; no celular desce para uma linha própria, na largura toda. Com texto, os resultados (só leitura: título, data, importância em texto, "Concluída") substituem a agenda; clicar num resultado abre o Dia da tarefa. "×" e Esc limpam e voltam à agenda. Os filtros do menu "Filtros" valem para a busca e são aplicados no servidor (`status` e `priority`), nunca no cliente; com a busca aberta o menu fica à vista mesmo com zero resultados, para a pessoa poder remover o filtro.**
  Por quê: a busca vale para todas as datas, e filtrar no cliente só os 50 carregados esconderia tarefas sem avisar; o resultado só leitura evita repetir no resultado as ações que o Dia já tem.
  <!-- dono, TESTE-11 -->
- **"Limpar concluídas": botão à direita de "Minha lista", afastado da contagem, com texto `--color-ink` e borda fina de 1px (`--color-line`; não um bloco cheio), no Dia e na Semana, só quando há ao menos uma concluída à vista (respeitados os filtros), com 44 px de altura no toque; não existe no Mês, na busca, carregando nem com erro de carga. Clicar abre a confirmação inline "Limpar N tarefas concluídas?" abaixo da linha (foco em "Cancelar", Esc cancela e devolve o foco ao botão; no envio o botão diz "Limpando…"; falha aparece num `role="alert"` e a confirmação continua aberta). Ao confirmar, o aviso `role="status"` diz "N tarefas concluídas removidas." ("1 tarefa concluída removida."), sem títulos e sem "Desfazer", some em 8 s com pausa por hover ou foco, e o foco vai ao campo "Nova tarefa". Em modo leitura o botão fica à vista e desabilitado (texto `--color-muted`, `cursor: not-allowed`, sem `opacity`, borda igual à normal).**
  Por quê: quem acumula concluídas apagava uma a uma, cada uma com a sua confirmação; o botão só aparece quando há o que limpar (menos controles à vista) e limita-se ao que a pessoa vê, para ela nunca apagar o que não está olhando; a confirmação diz o número para ela saber o tamanho do gesto, e o aviso só com a contagem confirma sem repetir dezenas de títulos. Não há "Desfazer" porque a restauração é por tarefa e o lote não tem caminho na interface. O botão tem borda e texto normal porque, como texto cinza pequeno colado na contagem "1 tarefa", passou despercebido ("não achei nenhum botão de limpar", 2026-12-22); a ação é rara e destrutiva, então vale o destaque, mas sem bloco cheio para não poluir.
  <!-- TESTE-22 -->
- **Com algum filtro ativo e o menu fechado, o botão mostra quantos (`Filtros 2`, nome acessível "Filtros (2 ativos)").**
  Por quê: a lista pode estar filtrada sem que os filtros estejam à vista.
  <!-- revisão 2026-12 -->
- **A agenda abre sem pular: antes de saber o dia (servidor e primeiro quadro), a faixa mostra sete células vazias da mesma altura (`.day-strip[data-placeholder]`); o Filtros fora de uso (Mês, lista vazia, carregando) fica invisível e fora do teclado (`.filters-slot`, `visibility: hidden`, `inert`), guardando o lugar; a importância do campo novo já sai "Média" do servidor. O e2e `layout-agenda-carregar.spec.ts` exige salto acumulado (CLS) abaixo de 0,05.**
  Por quê: a faixa e o Filtros entravam depois e empurravam a tela 10 px (CLS 0,24 no desktop, o "bom" é até 0,1); quem ia clicar errava o alvo.
  <!-- dono, 2026-12-15: auditoria com as skills do Emil Kowalski -->
- **Ao mudar o que aparece na agenda depois de carregar, reserve o lugar no que o servidor manda (mesma altura e largura) em vez de renderizar só quando o dado chega.**
  Por quê: elemento que aparece sem ação da pessoa empurra o resto (layout shift).
- **Menus (`MenuButton`, `apps/web/src/components/menu-button.tsx`): o painel vem logo depois do botão no HTML (o Tab entra nele), abre logo abaixo do botão, fecha com Esc (o foco volta ao botão) ou com um toque fora. Use esse componente para qualquer novo menu.**
  Por quê: mesmo comportamento em todo menu, e a ordem do Tab continua sendo a ordem visual.
- **Menu do cartão do Kanban: o botão ⋯ ("Ações do cartão") fica sempre à vista (também no toque), à direita do título e fora do botão que abre o cartão (dois botões irmãos). "Mover para <raia>" lista só as outras raias no mesmo painel (sem submenu; o cartão entra no fim); "Subir" e "Descer" ficam desabilitados nas pontas, nunca escondidos. Depois de mover, o foco fica no ⋯ do cartão e um aviso `role="status"` só para leitor de tela diz o destino ("Cartão movido para Feito", "para cima"), sem toast.** O painel dos menus ⋯ do cartão e da raia flutua (`MenuButton floating`: `position: fixed` ancorado no botão, para cima se faltar espaço embaixo): a faixa do quadro rola na horizontal (`overflow-x`) e cortaria o painel absoluto.
  Por quê: o último item ("Subir"/"Descer", "Apagar raia") saía pela metade no último cartão da última raia (TESTE-16, ajuste). O menu da agenda não usa `floating` e segue igual.
  Por quê: sem arrastar, o teclado e o leitor de tela precisam de um caminho completo; o botão dentro de botão é inválido e esconder o ⋯ o tira do toque; item desabilitado diz que a ação existe; o foco no ⋯ deixa a pessoa continuar movendo sem procurar o cartão, e o aviso visual duplicaria o que já se vê.
  <!-- revisão 2026-12 -->
- **Faixa de dias sem caixas: dia da semana, número e contagem em coluna de texto; o dia aberto é o único bloco (`--color-primary`); hoje fica no texto na cor do "hoje" (`--color-today`: lilás vivo `#B79CF0` no escuro, `#292531` no claro); dia sem tarefas não mostra o zero.**
  <!-- dono, 2026-12-04 (TESTE-9: sempre à vista) -->
- **No Dia, as linhas ficam coladas, sem fundo próprio, separadas por um fio fino, em vez de um cartão por tarefa.**
  Por quê: dezenas de cartões separados viram ruído visual; sem bloco, a lista fica direto sobre o fundo escuro.
  <!-- dono, TESTE-13 -->
- **No Dia, as ações da linha ficam sempre à vista, com ou sem hover: Detalhes, lixeira e o selo de importância. No toque, Média/Baixa viram texto discreto. Na Semana (coluna estreita), Detalhes sem descrição e Média/Baixa continuam só no hover ou no foco.**
  Por quê: escondidas no hover, o desenvolvedor não achava Detalhes nem a importância, e a lixeira sempre visível ficava sozinha na linha (TESTE-9).
  <!-- dono, 2026-12-04 (reestruturar) -->
- **Nova tarefa: o campo em destaque, sem borda visível (borda transparente, fundo `--color-field`: `#292531` no escuro, `#AAA2B3` no claro, com placeholder `#292531`), com o Adicionar no bloco de destaque dentro dele, no fim (no HTML, logo depois do campo); abaixo, numa linha discreta, data e importância fantasmas. No painel de edição da tarefa também não há bordas: nem no painel, nem nos campos (fundo `--color-panel-field`, `#45404F` no escuro e `#E2DDE7` no claro), nem no Cancelar, nem a linha acima dos botões.**
  Por quê: o dono pediu sem bordas; o fundo do campo basta para mostrar onde digitar. É exceção consciente ao 3:1 de borda de controle (o fundo do campo fica a 1,2–1,8:1 do fundo em volta); o foco continua com contorno de 2 px.
  <!-- dono, 2026-12-04 (reestruturar) -->
- **O cabeçalho (título e status da API): no desktop o título começa no mesmo x do texto dos itens da barra lateral, e o status termina na borda direita do cartão da agenda.**
- **O status da API só aparece quando ela está indisponível (pílula vermelha "API: indisponível"); com a API ok ou verificando, o texto fica só para o leitor de tela (`role="status"`, escondido visualmente).**
  Por quê: o dono pediu para tirar o "API: ok"; aviso que está sempre igual vira ruído, e o problema continua visível quando acontece.
  <!-- dono -->
  Por quê: o título e o menu formam uma coluna só à esquerda (TESTE-16, ajuste); o recuo do cartão deixava o título 27 px à direita dos itens.

## Layout do app

- **O `h1` do cabeçalho é a marca "Fluxo" (nome acessível "Fluxo") e aparece em todas as páginas; o título de cada página (Tarefas, Kanban, Mural) é um `h2` dentro da área central.**
  Por quê: o cabeçalho é a identidade do app e existe uma vez só; cada rota se anuncia por um `h2`.
  <!-- TESTE-16; nome Fluxo: dono, 2026-12-15 -->
- **Marca Fluxo (proposta B, "raias em movimento"): três raias arredondadas escalonadas, a última em lilás, e o nome desenhado em traços (`components/logo-fluxo.tsx`, SVG em linha). Raias e nome em `currentColor` (`--color-ink`: #e2dde7 no escuro, #292531 no claro); a raia lilás usa `--color-brand-accent` (#b79cf0) nos dois temas. Altura de ~24 px no cabeçalho (`1.9rem`; `1.6rem` no celular). Favicon: o símbolo sobre um quadrado #292531 de cantos arredondados (`app/icon.svg`). Os SVGs da marca ficam em `docs/marca/`. A aba se chama "Fluxo".**
  Por quê: o dono escolheu a B entre três propostas: é a mais nítida a 16 px e lembra as raias do Kanban e os blocos da agenda. O lilás no claro tem 1,7:1, por isso é só enfeite: o nome e as duas primeiras raias carregam a leitura (11,2:1 no claro e 13,6:1 no escuro).
  <!-- dono, 2026-12-15 -->
- **Barra lateral de 14rem à esquerda (`nav` "Principal" com Tarefas, Mural e Kanban, nessa ordem: o Kanban fica por último porque a lista de projetos cresce embaixo dele, sem empurrar os outros itens), do fim do cabeçalho ao fim da janela (`position: sticky` com `top: var(--app-header-h)`, altura = janela − cabeçalho, fundo `--color-backdrop` igual ao da página, separada do conteúdo por `border-right: 1px solid var(--color-separator)` (`#45404F` no escuro), sem cantos arredondados; o cabeçalho também é `position: sticky` (`top: 0`, fundo `--color-backdrop`, `border-bottom: 1px solid var(--color-separator)`, `z-index` acima do conteúdo e abaixo do fundo escurecido e da gaveta do celular) e tem altura fixa `--app-header-h` (4,5rem) para a conta fechar, sem faixa vazia ao rolar); a página atual leva `aria-current="page"` e um véu discreto da tinta (`color-mix` de `--color-ink` a 10% sobre o fundo; hover a 6%), sem o bloco cheio de `--color-primary` (pedido do dono: era exagerado). Com um projeto aberto, "Kanban" fica sem véu e só o projeto o leva. A área central mantém a largura máxima de 94rem.**
  Por quê: o marcador reaproveita o "item ativo" que o app já usa; `aria-current` dá a mesma informação ao leitor de tela. A barra em bloco pesava ao lado do fundo `#17151C`; com o mesmo fundo, uma linha fina da paleta basta para separar cabeçalho, barra e conteúdo.
  <!-- TESTE-16 -->
- **Abaixo de 768 px a barra vira gaveta pela esquerda (`min(18rem, 85vw)`), aberta pelo botão "Abrir menu" do cabeçalho (só o ícone `Menu` do lucide, `aria-label`, 44x44 px, com o título logo depois; `aria-expanded`), sobre um fundo escurecido. Esc, toque no fundo ou escolher um item a fecham e o foco volta ao botão. Fechada, fica `inert` e `visibility: hidden`; no desktop o botão não existe.**
  Por quê: sem `inert` o Tab pararia em links fora da tela; 768 px separa o celular do tablet, onde a barra já cabe.
  <!-- TESTE-16 -->
- **A ordem do HTML (cabeçalho, barra, área central) é a ordem visual nas duas larguras; nenhum CSS reordena.**
  Por quê: o Tab e o leitor de tela seguem o HTML.
  <!-- TESTE-16 -->

## Telas de conta

- **`/cadastro` e `/entrar` não têm cabeçalho nem barra lateral: um cartão de até 400 px, centralizado, com a marca, o título, os campos, o botão principal na largura toda e, embaixo, o link para a outra tela (no cadastro, antes dele, o preço em `--color-muted`). Sem seletor de tema: vale o salvo ou o do sistema.**
  Por quê: antes de entrar não há o que navegar; a moldura do app ofereceria páginas que ainda não são da pessoa.
  <!-- TESTE-20 -->
- **Rótulo visível em cima de cada campo (nunca só o placeholder) e o erro embaixo dele, ligado por `aria-describedby`; o foco vai ao primeiro campo recusado. Sem `maxLength`.**
  Por quê: o placeholder some ao digitar; com `maxLength` o texto colado seria cortado sem aviso, e a pessoa criaria uma senha diferente da que pensa.
  <!-- TESTE-20 -->
- **"Mostrar senha" é um botão de ícone (olho) dentro do campo, à direita, sempre à vista, com 44 px, no cadastro e na entrada.**
  Por quê: sem confirmar a senha, ver o que se digitou é o que evita criar ou errar a senha às cegas, sobretudo no celular.
  <!-- TESTE-20 -->
- **E-mail ou senha errados mostram uma mensagem só, no formulário, sem apontar o campo; o que foi digitado continua lá.**
  Por quê: apontar o campo revelaria se o e-mail tem conta; apagar o que foi digitado obrigaria a recomeçar.
  <!-- TESTE-20 -->
- **Enquanto envia, o botão fica desabilitado: perde o bloco de destaque e fica só a borda, com o texto em `--color-muted`, sem opacidade.**
  Por quê: o clique duplo criaria dois pedidos, e cada tentativa conta no limite.
  <!-- TESTE-20 -->
- **Limite de tentativas (429): "Muitas tentativas. Tente de novo em alguns minutos." no formulário, sem apontar campo, sem dizer quanto falta; o botão volta a funcionar e o que foi digitado fica.**
  Por quê: a pessoa precisa saber que o problema não é a senha digitada; o limite vale por e-mail e por IP, e um tempo exato ajudaria a adivinhar até quando tentar.
  <!-- TESTE-20 -->

## Menu da conta e sessão

- **O rodapé da barra lateral (e da gaveta no celular) é um botão fantasma na largura toda com o nome da pessoa (uma linha, com reticências) e a seta para cima; fica preso embaixo mesmo com a barra rolando. O menu abre para cima, na largura do botão: o texto da situação em `--color-muted`, o botão da assinatura embaixo dele e "Sair" por último. Sem resposta do servidor, o botão diz "Conta" e o "Sair" continua lá, sem texto de cobrança. No toque, 44 px.**
  Por quê: sair precisa estar sempre à mão, também na gaveta; o painel absoluto serve na gaveta, onde o `transform` deslocaria um painel `fixed`.
  <!-- TESTE-20 -->
- **O texto da situação vem da `situacao` do servidor, nunca do relógio do navegador: "Grátis até dd/mm", "Assinatura ativa · renova em dd/mm", "Pagamento pendente: atualize o cartão", "Assinatura cancelada · acesso até dd/mm", "Período grátis encerrado" (sem assinatura) ou "Assinatura encerrada". Grátis e modo leitura mostram "Assinar por R$ 9,90/mês"; ativa, pendente e cancelada mostram "Gerenciar assinatura", em destaque (bloco `--color-primary`) só quando pendente, e os demais botões ficam fantasmas. Conta isenta não vê texto nem botão de cobrança. A situação é lida de novo a cada troca de página.**
  Por quê: quem decide o acesso é o servidor, e o relógio do navegador pode estar errado; só o pagamento pendente pede ação urgente, então só ele ganha destaque; o webhook muda a conta por fora, e a próxima página já deve mostrar a situação nova.
  <!-- TESTE-21 -->
- **Assinar e gerenciar não pedem confirmação (nada é cobrado antes da tela da Stripe). Há um pedido por vez em toda a tela: o botão do menu e o do aviso dividem a trava e ficam desabilitados enquanto o pedido anda. Na falha (503, rede) a mensagem aparece junto do botão, que volta a funcionar; no 409 a situação é lida de novo.**
  Por quê: dois cliques ou dois botões não podem abrir duas sessões de pagamento; a falha da Stripe não pode deixar a pessoa sem saída.
  <!-- TESTE-21 -->
- **Conta com pagamento pendente vê, no topo do conteúdo de toda página do app, o aviso "Pagamento pendente: atualize o cartão" com "Gerenciar assinatura".**
  Por quê: o menu fica fechado; quem está pendente precisa saber antes de perder o acesso.
  <!-- TESTE-21 -->
- **Conta em modo leitura (`leitura`, não isenta) vê, como primeira coisa do conteúdo de toda página do app, o aviso "Seu período grátis acabou. Seus dados estão aqui: assine para voltar a editar." (com assinatura encerrada: "Sua assinatura acabou. Seus dados estão aqui: assine para voltar a editar.") e o botão "Assinar por R$ 9,90/mês" no bloco `--color-primary`, à direita. Ele fica preso (`sticky`) logo abaixo do cabeçalho ao rolar, no fundo `--color-surface` com texto `--color-ink`, raio de 6 px e sem vermelho; no celular o botão desce, na largura toda. Nas outras situações o aviso não aparece.**
  Por quê: quem perdeu a edição precisa entender o motivo e ter a saída à mão em qualquer ponto da página; vermelho diria "erro", e o app não falhou, a conta é que venceu.
  <!-- TESTE-21 -->
- **Em modo leitura o que mostra estado ou cria fica à vista e desabilitado (campo de nova tarefa, data, importância, "Adicionar", caixas de concluir, seletores de importância das linhas, "Novo recado", "Nova raia", "Novo cartão", "Novo projeto" na lista e no estado vazio); o que só age some (lixeira, "Editar", ⋯ de recado, cartão, raia e projeto, lixeira do projeto, alça de redimensionar). Nada se arrasta. O desabilitado usa texto `--color-muted` e `cursor: not-allowed`, sem `opacity`, com contraste de pelo menos 3:1 (o "Adicionar" e o "Novo projeto" do bloco de destaque trocam o fundo por `--color-surface`). Navegar (dia, visão, filtros, busca, projetos) segue igual.**
  Por quê: esconder o que cria faria a pessoa achar que perdeu os dados ou o recurso, e desabilitado diz "existe, mas agora não"; o que só age não tem estado para mostrar, então sai e não deixa um botão que não faz nada. Sem `opacity`, o contraste não cai abaixo de 3:1.
  <!-- TESTE-21 -->
- **Em modo leitura, clicar num recado abre o texto inteiro num diálogo "Recado" só para leitura (sem campo, barra de edição ou excluir, "Fechar" devolve o foco ao recado), e o cartão do Kanban abre com título e descrição somente leitura, sem Salvar, Excluir nem Cancelar (o ✕ fecha).**
  Por quê: os dados são da pessoa e ela precisa lê-los inteiros (o recado é cortado na borda do papel); editar fica de fora porque a API recusaria.
  <!-- TESTE-21 -->
- **Escrita recusada com 402 (a conta venceu com a tela aberta) desfaz a mudança otimista e mostra a mensagem do servidor ("Assine para voltar a editar"), nunca o erro genérico; a conta é lida de novo na hora, e o aviso e as travas aparecem sem recarregar a página. Se a conta voltar a ter acesso, o aviso e as travas somem na próxima leitura de `eu` (troca de página).**
  Por quê: o erro genérico ("tente novamente") faria a pessoa repetir a ação sem saber por quê; ler a conta de novo evita esperar a próxima troca de página para explicar o que aconteceu.
  <!-- TESTE-21 -->
- **`/assinatura?retorno=ok|cancelado` (a volta da Stripe) não tem cabeçalho nem barra lateral: um cartão centralizado, como o de `/entrar`, com título "Assinatura", a mensagem e "Voltar ao app" (que leva a `/tarefas`; a página não redireciona sozinha). No `ok` consulta `eu` a cada 2 s, mostra "Confirmando pagamento…" e, ao virar ativa (ou pendente, cancelando), "Assinatura confirmada."; em 30 s sem confirmação (também com `eu` falhando) diz "Ainda não recebemos a confirmação. Ela pode levar alguns minutos." e para. No `cancelado`: "Assinatura não concluída. Nada foi cobrado.", sem consultar.**
  Por quê: o webhook pode demorar mais que a volta do navegador, e afirmar uma cobrança que ainda não consta (ou o contrário) deixaria a pessoa insegura; desistir em 30 s evita consultar para sempre.
  <!-- TESTE-21 -->
- **"Sair" não pede confirmação. Enquanto envia, fica desabilitado em `--color-muted`; se falhar, a pessoa continua no app e o menu mostra "Não foi possível sair. Tente novamente.". Saindo, a página é substituída no histórico.**
  Por quê: sair não perde nada gravado; dizer que saiu sem ter encerrado a sessão no servidor deixaria a conta aberta; "voltar" não pode mostrar os dados.
  <!-- TESTE-20 -->
- **Sem sessão, qualquer página do app leva a `/entrar`, que depois devolve a pessoa à página pedida. Sessão vencida no meio do uso (401) faz o mesmo, uma vez só e sem mensagem de erro na tela que está saindo.**
  Por quê: quem abre um link quer chegar nele; um erro piscando antes da troca de tela só confunde.
  <!-- TESTE-20 -->
- **Esc num menu aberto dentro da gaveta fecha só o menu.**
  Por quê: cada Esc desfaz um passo.
  <!-- TESTE-20 -->

## Quadro Kanban

- **Cada projeto tem o próprio quadro, em `/kanban/<id>`; `/kanban` abre o primeiro projeto (ou convida a criar o primeiro, sem a barra de ações) e um id inexistente, excluído ou que não é número mostra "Projeto não encontrado" com o link ao primeiro projeto, sem quebrar a tela.**
  Por quê: o endereço próprio deixa recarregar, voltar e copiar o link caírem no mesmo quadro; o desvio de `/kanban` é no cliente porque o servidor do Next não enxerga a API em tempo de build.
  <!-- TESTE-19 -->
- **A lista de projetos fica na barra lateral, embaixo de "Kanban", num submenu no padrão do Sidebar do shadcn/ui (`components/ui/collapsible.tsx`, a API do Collapsible do shadcn sobre HTML nativo, sem Radix): à direita de "Kanban", a seta "Projetos" (`aria-expanded`, gira 90° aberta, sem giro com movimento reduzido, 44 px no celular) abre e fecha; o submenu é recuado com uma linha vertical `--color-separator` à esquerda. Aberto dentro do Kanban (`/kanban` e `/kanban/*`), fechado ao ir para Tarefas e Mural; a seta abre em qualquer página e fecha sem sair dela (pedido do dono: a lista aberta em toda página pesava a barra). Dentro dele: um link por projeto, na ordem de criação, recuado, com o nome (uma linha, reticências e `title` com o nome inteiro) e a contagem de cartões em `--color-muted` à direita, e "+ Novo projeto" no fim. O projeto aberto leva `aria-current="page"`, o mesmo véu da página atual e o nome em negrito (o hover é o véu mais fraco); o campo "Nome do projeto" não tem borda, só o véu de fundo e o contorno de foco; "Kanban" também fica ativo em qualquer `/kanban/*`. No celular a lista vive dentro da gaveta, com alvo de 44 px; escolher um projeto fecha a gaveta e devolve o foco ao botão do menu. Se a lista falhar, um aviso pequeno com "Tentar de novo" ocupa o lugar dela e o resto do menu segue.**
  Por quê: trocar de projeto é o gesto mais comum e precisa estar a um toque de qualquer tela; `aria-current` no projeto e na seção diz ao leitor de tela onde a pessoa está sem esconder o contexto; a falha da lista não pode derrubar a navegação.
  <!-- TESTE-19 -->
- **O cabeçalho do quadro tem o nome do projeto em `h2` e, embaixo, "Kanban" pequeno (`--color-muted`, `--type-small`, como a dica do Mural); carregando e erro mantêm o cabeçalho. O HTML segue a ordem visual: título, barra, campo de nova raia, raias.**
  Por quê: o nome diz em que quadro a pessoa está; o "Kanban" embaixo mantém a seção reconhecível sem competir com o nome.
  <!-- TESTE-19 -->
- **Criar projeto: "+ Novo projeto" no fim da lista vira o campo "Nome do projeto" (até 50 caracteres, com foco, sem botões: Enter cria, Esc cancela e devolve o foco ao botão). O nome vazio mostra "Dê um nome ao projeto" e o repetido (sem distinguir caixa nem espaços nas pontas) mostra "Já existe um projeto com esse nome", sempre embaixo do campo, que continua aberto; falha do servidor mantém o texto e avisa. Criado, a página abre o projeto novo (com "A fazer", "Fazendo" e "Feito"), o campo fecha, o foco vai ao título e, no celular, a gaveta fecha sem puxar o foco ao botão do menu. O botão "Novo projeto" do estado vazio abre esse mesmo campo (e a gaveta, no celular).**
  Por quê: criar na própria lista mantém o gesto onde a pessoa já olha; sem botões o campo cabe na largura da barra e o teclado do celular já traz o Enter; a recusa do nome vem do servidor, que é quem garante a unicidade; o foco no título diz onde a pessoa chegou.
  <!-- TESTE-19 -->
- **Renomear projeto: o ⋯ "Ações do projeto" (alvo de 44 px, sempre à vista, também no toque) fica ao lado do nome, só com "Renomear"; ao lado dele, a lixeira "Excluir projeto" (ícone, 44 px, sempre à vista) é o único caminho para excluir. "Renomear" troca o nome por um campo com "Salvar" e "Cancelar", igual ao da raia (Enter salva, Esc cancela, vazio e repetido mostram o erro e mantêm o campo); título e lista mudam juntos e o foco volta ao ⋯.**
  Por quê: o mesmo padrão da raia evita ensinar outro gesto; o ⋯ visível não depende de hover, que o toque não tem.
  <!-- TESTE-19 -->
- **Excluir projeto é definitivo e não tem "Desfazer": a lixeira abre um modal de confirmação (`components/ui/dialog.tsx` com `role="alertdialog"`: o resto da página fica inerte; título em `--color-danger`, foco em "Cancelar", Esc, "Cancelar" e clique no fundo cancelam e devolvem o foco à lixeira) diz "Excluir o projeto “X”?" e "Somem junto N raias e M cartões. Isso não pode ser desfeito." O projeto sai da lista na hora, a página abre o anterior (o seguinte, se era o primeiro) com o foco no título, e excluir o último leva ao estado vazio. Se o servidor recusar, o projeto volta ao mesmo lugar da lista, a página fica nele e um aviso `role="alert"` diz o motivo.**
  Por quê: o dono não achava o "Excluir projeto" dentro do ⋯; a lixeira à vista diz o que faz, e o modal deixa claro que a ação é séria e definitiva.
  Por quê: apagar um quadro leva raias e cartões junto, então a contagem mostra o tamanho da perda antes de confirmar; sem desfazer, o foco inicial em "Cancelar" protege do Enter por engano; o último projeto é excluível porque o estado vazio já convida a criar outro.
  <!-- TESTE-19 -->
- **Raias lado a lado numa faixa que rola na horizontal (`overflow-x: auto` no quadro, nunca na página); cada raia ocupa `flex: 1 1 0` com `min-width: min(20rem, 85vw)` e sem largura máxima (poucas raias dividem a faixa por igual e a última termina na borda direita da barra; com muitas, cada uma fica em 20rem e o quadro rola), fundo `--color-surface`, raio 6 px e cresce com os cartões (a página rola na vertical, sem rolagem dentro da raia). No celular a faixa usa `scroll-snap-type: x mandatory` e cada raia `scroll-snap-align: start`, para a rolagem parar no início de uma raia.**
  Por quê: com 10 raias de 20rem não cabe tudo na janela; parar no início da raia evita deixar duas raias cortadas ao meio.
  <!-- TESTE-16 -->
- **Cartão em `--color-canvas` com borda `--color-line` (só tokens, sem hex solto), título inteiro (quebra a linha, sem corte); cabeçalho da raia numa faixa escura nos dois temas (largura toda da raia, fundo `--color-lane-header`: `#45404F` no escuro e `#292531` no claro, pedido do dono; linha de 1 px `--color-divider` embaixo, cantos de cima arredondados); nome, contagem e ⋯ da raia em `--color-lane-header-ink` (`#E2DDE7`, 7,5:1 e 11,2:1), hover do ⋯ em `--color-lane-header-hover` e "Nenhum cartão" em `--color-muted`; a contagem usa `tabular-nums` e `pt-BR`. A raia é uma região nomeada pelo nome e descrita pela contagem ("2 cartões"); o texto `sr-only` fica dentro de um pai `position: relative`.**
  Por quê: texto `sr-only` é absoluto; sem pai posicionado ele escapa da faixa com rolagem e a página ganha rolagem de lado.
  <!-- TESTE-16 -->
- **As ações do quadro ficam numa barra à direita do título "Kanban", na mesma linha: "+ Nova raia" e "+ Novo cartão", nessa ordem, botões fantasmas (sem borda até o foco), sempre à vista (também no toque). No celular (até 767 px) a barra desce para baixo do título, os dois lado a lado, com alvo de 44 px. Não há "Novo cartão" no pé das raias nem coluna "Nova raia" no fim do quadro. O HTML segue a ordem visual: título, barra, campo de nova raia, raias.**
  Por quê: uma barra só no topo acha-se sem rolar a faixa de raias (com 10 raias o fim do quadro fica longe), e um botão por raia repetia o mesmo controle dez vezes.
  <!-- TESTE-16 -->
- **"Nova raia" abre o campo (nome, "Criar", "Cancelar"; Enter cria, Esc cancela, 50 caracteres no máximo) logo abaixo da barra, fora da faixa das raias. Com 10 raias o botão fica desabilitado e "Limite de 10 raias" aparece escrito sob ele, sem depender de foco ou hover. Ao fechar o campo (Esc, "Cancelar" ou depois de criar) o foco volta ao botão "+ Nova raia", que não sai do DOM.**
  Por quê: controle desabilitado sem motivo à vista deixa a pessoa sem saber o que fazer; hover não existe no celular; sem devolver o foco ele cairia no `body` e quem usa teclado perderia o lugar.
  <!-- TESTE-16 -->
- **"Novo cartão" abre o diálogo do cartão em branco com o campo "Raia" (`Select` com as raias já confirmadas na ordem do quadro, a primeira escolhida); "Salvar" cria o cartão no fim da raia escolhida. Sem raias, o botão fica desabilitado e "Crie uma raia primeiro" aparece escrito sob ele. Uma raia recém-criada ainda não confirmada pelo servidor (id temporário) não aparece no campo.**
  Por quê: o botão único precisa saber o destino; a raia otimista ainda não existe no servidor e um POST nela falharia.
  <!-- TESTE-16 -->
- **O cartão é um botão com o título inteiro (quebra em qualquer ponto, nunca alarga a raia), com altura mínima de 6,5rem (83 px, o dobro de uma linha; pedido do dono: mais baixo parecia uma tira) e o título no topo; um ícone discreto de texto aparece quando há descrição. "Novo cartão" está na barra do quadro. Os dois abrem o mesmo diálogo modal em tela quase cheia (`components/ui/dialog.tsx`, variante `fullscreen` opt-in, sobre o `<dialog>` nativo): margem de 24 px em volta no desktop, janela inteira até 767 px, e a página atrás não rola enquanto ele está aberto (`overflow: hidden` no `body`, devolvido ao fechar). No padrão dos apps de quadro (Linear, Notion, Trello), sem nenhuma borda ou linha (pedido do dono): o painel não tem contorno, e as três faixas se separam pela cor — barra no topo e rodapé em `--color-surface-band` (`#45404F` no escuro, `#E2DDE7` no claro; texto todo em `--color-ink` ali, porque o secundário daria 4,06:1 no escuro) e o miolo em `--color-surface`. A barra tem o nome da tela ("Novo cartão" ou "Cartão", o `h2` do diálogo) e o "Fechar" ✕; uma coluna que usa a largura toda do diálogo para a escrita (só o recuo lateral do miolo), onde título, raia e descrição começam na mesma borda; título grande sem caixa (placeholder "Título do cartão"), com fundo `--color-danger-surface` só com erro; a raia como propriedade (rótulo "Raia" discreto e o valor numa pílula sem borda, fundo `--color-backdrop`: select no cartão novo, texto no existente); descrição sem caixa (placeholder "Adicione uma descrição…", fonte da interface, entrelinha 1,6) ocupando a altura que sobra e rolando por dentro; título e descrição não mudam de cor no foco (pedido do dono), o cursor mostra onde se escreve; rodapé com "Excluir cartão" à esquerda no existente e, à direita, a dica "Ctrl ou ⌘ + Enter salva" (teclas em fundo `--color-backdrop`; escondida no toque e abaixo de 768 px), "Salvar" e "Cancelar". O foco começa no título no cartão novo e na descrição, com o cursor no fim, no existente; Ctrl/Cmd+Enter salva. Ao fechar, o foco volta ao botão que abriu (ao "Novo cartão" da barra se o cartão foi excluído).** <!-- TESTE-17 -->
  Por quê: caixas cinzas em larguras diferentes (título na largura toda, descrição centralizada) deixavam a tela desalinhada e pesada; campos sem caixa numa coluna só leem como um documento, como nos apps de mercado. A descrição aceita 50.000 caracteres e a pessoa escreve a especificação inteira da tarefa no cartão, o que não cabe num diálogo de 32rem com 6 linhas; topo e rodapé fixos mantêm Salvar e Fechar sempre à mão; o dono pediu a largura toda para a escrita, trocando a coluna de leitura de 46rem por mais texto à vista; quem abre um cartão existente quase sempre vai ler ou continuar o texto, por isso o foco na descrição; a trava de rolagem evita que a roda mova o quadro escondido atrás. O `<dialog>` com `showModal()` já prende o foco, deixa o quadro inerte e fecha com Esc.
  <!-- TESTE-16 -->
- **Cancelar, Fechar, Esc e clique na margem fecham o diálogo do cartão; se algo foi digitado ou mudado, perguntam "Descartar alterações?" (foco em "Continuar editando", que devolve o foco ao campo). "Excluir cartão" abre "Excluir este cartão?" no rodapé do diálogo, com o foco em "Cancelar"; Esc cancela só a confirmação (o `preventDefault` impede o navegador de fechar o diálogo junto). Salvar e Excluir são otimistas: o diálogo fecha na hora e, se o servidor recusar, o quadro volta ao que era e um aviso `role="alert"` acima do quadro cita o cartão pelo título.**
  Por quê: perder texto digitado sem aviso é o pior erro de um formulário; a confirmação inline é a mesma da lixeira da agenda; sem desfazer, a exclusão pede um segundo passo.
  <!-- TESTE-16 -->
- **Menu da raia: o botão ⋯ ("Ações da raia") fica sempre à vista (também no toque), no fim do cabeçalho da raia, com Renomear, "Mover para a esquerda", "Mover para a direita" e "Apagar raia" nessa ordem. Os itens de mover ficam desabilitados nas pontas (nunca escondidos). Na única raia que sobrar, "Apagar raia" fica desabilitado e o motivo ("O quadro precisa ter ao menos uma raia") aparece escrito dentro do menu. A raia ainda não confirmada pelo servidor (id temporário) não tem menu. Depois de mover, o foco fica no ⋯ da raia e um aviso `role="status"` só para leitor de tela diz o sentido. Itens desabilitados dos menus do cartão e da raia ("Subir"/"Descer" nas pontas, mover raia, "Apagar raia") usam texto `var(--color-muted)` e `cursor: not-allowed`, sem `opacity` (que derrubaria o contraste abaixo de 3:1) e sem o vermelho do hover do destrutivo: sem isso eles pareciam ativos (mesma cor, cursor de clique) e o clique não fazia nada.**
  Por quê: controle desabilitado sem motivo à vista deixa a pessoa sem saber o que fazer; esconder o item muda a posição dos outros; no toque não existe hover.
  <!-- TESTE-16 -->
- **Renomear a raia é no próprio cabeçalho: o nome vira um campo com "Salvar" e "Cancelar" visíveis (Enter salva, Esc cancela, 50 caracteres, vazio mostra o erro e não envia); ao fechar o foco volta ao ⋯. Apagar abre uma confirmação inline na raia (`alertdialog`, foco em "Cancelar", Esc cancela, só uma aberta no quadro). Sem cartões: "Apagar a raia “X”?". Com cartões: o texto diz quantos há, o seletor "Mover todos para" lista as outras raias (a primeira escolhida) e o único botão que confirma é "Mover e apagar": não existe apagar a raia junto com os cartões. Depois de apagar o foco vai ao título da página (a raia some). Tudo é otimista; se o servidor recusar, a raia (e os cartões) voltam e um aviso `role="alert"` mostra o motivo.**
  Por quê: perder cartões por um clique é o pior erro de um quadro; o destino escolhido evita que o cartão suma sem a pessoa saber; foco no vazio deixa quem usa teclado perdido.
  <!-- TESTE-16 -->
- **O carregando do quadro mostra três blocos com a forma da raia (mesma regra de largura da raia, `flex: 1 1 0` e `min-width: min(20rem, 85vw)`, fundo `--color-surface`, raio 6 px, só tokens, sem animação) e o texto "Carregando o quadro…" para leitor de tela; nunca as linhas de esqueleto da lista.**
  Por quê: o esqueleto com a forma do que vem evita o salto de layout quando o quadro chega.
  <!-- TESTE-16 -->

## Mural

- **Cabeçalho como o do Kanban: `h2` "Mural" e, embaixo, a dica "Arraste os recados para organizar; clique para editar." em `--color-muted` e `--type-small`; as ações ficam à direita, na mesma linha. Abaixo, o painel de largura toda (`section` nomeada pelo título) em `--color-surface`, sem borda, raio 6 px, com pontos de fundo (`radial-gradient` de 1 px a cada 1,5rem no token `--color-mural-dot`), altura mínima de 40rem que cresce até o recado mais baixo mais 6rem.**
  Por quê: o desenho aprovado (TESTE-18, `specs/TESTE-18/prototipo/`, variante B); os pontos dão a ideia de quadro de cortiça sem competir com os recados, e o painel que cresce nunca corta um recado salvo mais abaixo.
  <!-- dono, TESTE-18 -->
- **O recado é um `article` nomeado pelo texto, solto no painel em rem (`left`, `top`, `width`, `height` por variáveis CSS), com `z-index` da camada salva, inclinação de −2° a 2° calculada do `id` (não gravada), raio 3 px, sombra `--shadow-note` e faixa de cola de 1,9rem no topo (o próprio papel com 7% do texto, sem borda). Texto em `--color-note-ink`, 1,2rem, peso 500, entrelinha 1,4, `pre-wrap` e `overflow-wrap: anywhere`; o que não cabe é cortado na borda do papel pelo botão do texto (`.note-body` com `overflow: clip`, nada rola dentro dele); o papel em si não corta nada, para a barra de edição e o painel do ⋯ saírem dele. No mural mais estreito que a posição salva, o recado é desenhado encostado na borda direita, sem gravar nada. No HTML os recados vêm na ordem da grade (`position`).**
  Por quê: rem acompanha a fonte, então o papel não muda de forma com o zoom nem com a largura; a inclinação pelo `id` é a mesma em qualquer aparelho; o recado cortado na borda mantém o mural arrumado (o esmaecido no fim fica para depois); a ordem do HTML é a do celular, e no desktop a camada vem do `z-index`, então o Tab segue a mesma ordem nas duas larguras.
  <!-- dono, TESTE-18 -->
- **Exceção de cor: o papel dos recados usa cinco cores fora da paleta, iguais nos dois temas, cada uma com token próprio no `globals.css`: Amarelo `#EFE3AC`, Rosa `#F0CAD6`, Menta `#C5E4D4`, Céu `#C6D8EE`, Pêssego `#F3D0B8` (`--color-note-*`), com texto `#17151C` (`--color-note-ink`; 12,2:1 a 14,0:1). Os pontos do fundo também saem da paleta no claro: `#9B93A4` (`--color-mural-dot`; `#45404F` no escuro). Nenhum hex no `mural.css`.**
  Por quê: o dono escolheu o post-it clássico suave (variante B) para os recados lerem como papel colado; a mesma cor nos dois temas faz o recado ser reconhecido pela cor; `#9B93A4` é o tom do protótipo aprovado (o `#716879` da paleta pesava). Fora do papel e dos pontos, a moldura segue os tokens da paleta.
  <!-- dono, TESTE-18 -->
- **Carregando: o texto "Carregando o mural…" para leitor de tela e o painel vazio, sem esqueleto de linhas. Erro: "Não foi possível carregar o mural." com "Tentar de novo" (`Alert` `role="alert"`). Vazio: "Nenhum recado ainda" e "Use “Novo recado” para colar o primeiro.", centralizados no painel.**
  Por quê: recado não tem forma fixa para um esqueleto imitar; o painel já reserva o espaço e evita o salto quando os recados chegam.
  <!-- TESTE-18 -->
- **"+ Novo recado" é um botão fantasma à direita do título, na mesma linha (como o "+ Novo cartão"). Ele cola um rascunho vazio, amarelo, 14x14rem, no primeiro espaço livre do mural (de 1rem em 1rem, da esquerda para a direita e de cima para baixo, a partir de 1,5; 1,5, com 1rem de folga entre papéis; sem espaço, 1,5rem abaixo do recado mais baixo), já em edição, e a tela rola até ele. Fechar o rascunho o salva, com ou sem texto: vazio, ele fica no mural só com a cor (o leitor de tela o chama de "Recado vazio"). "Excluir" na barra do rascunho o tira sem pedido. Recado ainda sem id do servidor não tem ⋯ nem abre a edição.**
  Por quê: o recado novo aparece onde a pessoa vê e não cobre nenhum outro; o dono pediu que o recado em branco valha (um papel colorido marca um lugar no mural), e apagar continua sendo um gesto explícito.
  <!-- dono, TESTE-18 -->
- **Edição no próprio papel: o texto é um botão (o nome é o texto) e o clique abre o campo "Texto do recado" (placeholder "Escreva o recado…", 280 caracteres, também ao colar) com o cursor no fim; o recado sobe por cima dos outros, perde a inclinação e ganha `--shadow-note-lift`, e o foco contorna o papel inteiro (`--color-focus`). Logo abaixo, centralizada e contida na largura do mural, a barra `role="toolbar"` "Edição do recado" na faixa `--color-lane-header` (texto `--color-lane-header-ink`, foco no mesmo tom da faixa): as cinco cores (grupo "Cor do recado", bolinhas com `aria-pressed` e ✓), "Excluir" e "Pronto". Esc, Ctrl/⌘+Enter e "Pronto" salvam (texto aparado) e devolvem o foco ao texto; o clique fora também salva, sem mexer no foco. Enter quebra a linha. Mudar a cor vale na hora (e vai ao servidor na hora), sem fechar a edição. Recado salvo que fica vazio continua salvo, vazio (um `PATCH` com texto vazio), sem aviso.**
  Por quê: editar onde o recado está é o gesto de um post-it; a faixa escura nos dois temas repete o cabeçalho das raias e se destaca sobre qualquer cor de papel; o foco de volta ao texto mantém o lugar de quem usa teclado; esvaziar não exclui, porque recado vazio vale (pedido do dono).
  <!-- dono, TESTE-18 -->
- **Menu ⋯ "Ações do recado" sempre à vista, no canto direito da faixa de cola, na cor do texto do papel; o painel fica na mesma faixa escura da barra, dentro do recado (que sobe por cima dos outros enquanto ele está aberto), com "Mover para frente", "Tamanho" (Pequeno 11x11, Médio 14x14, Grande 20x18, lado a lado, o atual com `aria-pressed` e o bloco claro), "Mudar cor" (as cinco cores, `aria-pressed` e ✓; o menu fica aberto para mostrar a cor marcada) e "Excluir". "Mover para frente" e "Tamanho" fecham o menu com o foco de volta no ⋯ e o leitor de tela ouve "Recado trazido para a frente" ou "Recado grande, com 20 por 18"; o tamanho que passaria da borda direita faz o recado recuar para a esquerda. No HTML o ⋯ vem depois do texto e o painel logo depois do ⋯.**
  Por quê: no toque não existe hover, então o ⋯ não se esconde; o painel absoluto dentro do papel acompanha o recado (um painel `fixed` dentro do papel inclinado teria o papel como referência).
  <!-- dono, TESTE-18 -->
- **Arrasto livre só com mouse ou caneta e tela a partir de 768 px (`(hover: hover) and (pointer: fine) and (min-width: 768px)`, `useMediaQuery` de `lib/use-media-query.ts`): pelo texto do recado (cursor de mão), começa depois de 6 px (`DRAG_THRESHOLD_PX`); até 6 px é clique e abre a edição, e o clique que o navegador solta depois de um arrasto não abre. O recado acompanha o ponteiro preso às bordas esquerda, de cima e direita do mural (para baixo o mural cresce até ele), perde a inclinação, cresce 3% e ganha `--shadow-note-lift`; ao soltar, `x` e `y` vão ao servidor em rem com uma casa. Esc, `pointercancel` e a janela perder o foco devolvem o recado sem pedido. Toque nunca arrasta.**
  Por quê: o limiar separa o clique (editar) do gesto (mover), como na agenda e no Kanban; as bordas mantêm o recado inteiro à vista, e o mural que cresce dispensa rolagem automática; o Esc desfaz um arrasto sem querer; no toque, mexer o dedo é rolar a página.

- **Alça "Redimensionar recado" no canto inferior direito (mesma condição do arrasto): botão de 24x24 px com três riscas no texto do papel a 65% sobre o próprio papel (3:1 ou mais nas cinco cores), `cursor: nwse-resize` (em toda a página enquanto puxa), abaixo do ⋯ na camada. Puxar muda largura e altura livres, em passos de 0,5rem, de 10x8 a 28x24rem e sem passar da borda direita; o recado não sai do lugar e a edição não abre. Com o foco nela, as setas mudam 1rem (Shift, 4rem), descritas por "Setas mudam o tamanho em 1 rem; com Shift, em 4.", e o leitor de tela ouve "Recado com 16 por 12" (também no limite). Cada tecla é um pedido, na fila do mural.**
  Por quê: o canto é onde a pessoa procura a alça (como numa janela); as riscas na cor do papel aparecem sem pesar; as setas dão o mesmo controle a quem não usa mouse.

- **Camada: fica por cima o último mexido. Arrastar, redimensionar (alça, setas ou "Tamanho") e "Mover para frente" sobem o recado na hora (o servidor faz o mesmo); mudar texto ou cor não. Durante o gesto o recado fica acima de todos. Posição, tamanho e camada são otimistas: se o servidor recusar, voltam ao que eram e um `role="alert"` acima do painel cita o recado.**
  Por quê: o recado com que a pessoa acabou de mexer é o que ela quer ver inteiro; texto e cor não mudam a arrumação do mural.

- **Excluir recado (pela barra ou pelo ⋯) não pede confirmação: o recado some na hora, o foco vai para "+ Novo recado" e um aviso fixo no pé da tela, centralizado (`role="status"`, faixa `--color-lane-header`), diz "Recado excluído." com "Desfazer". O aviso some em 8 s; hover ou foco nele pausam o relógio (ao sair ele recomeça inteiro) e ele some de qualquer jeito 50 s depois da exclusão; uma exclusão nova substitui o aviso. "Desfazer" traz o recado igual (posição, tamanho, cor e camada) e põe o foco no ⋯ dele; se falhar, um `role="alert"` dentro do aviso explica (rede e 5xx mantêm o botão; 4xx, como o prazo vencido, o tira). Criar, salvar, mudar a cor e excluir são otimistas: se o servidor recusar, o mural volta ao que era e um `role="alert"` acima do painel cita o recado pelo texto; no 404 o recado sai e a lista é buscada de novo.**
  Por quê: recado é anotação rápida e barata, e o Desfazer devolve o que um clique errado levou sem pôr um passo a mais em cada exclusão (o cartão do Kanban pede confirmação porque não tem Desfazer); o aviso no pé da tela fica à vista mesmo com um mural mais alto que a janela; o teto de 50 s cabe nos 60 s em que o servidor ainda restaura.
  <!-- dono, TESTE-18 -->

- **Mural no celular e na tela de toque (`(max-width: 767px), (pointer: coarse)`, a mesma consulta no `mural-celular.css` e no `TOUCH_GRID_QUERY` de `lib/use-media-query.ts`; o tablet de toque também): o painel vira uma grade de 2 colunas com 0,75rem de folga e de margem, os recados quadrados (`aspect-ratio: 1`) da largura da coluna, sem inclinação, sem alça e sem arrasto, na ordem de `position` (a do HTML; nada é reordenado no CSS). Tamanho e posição salvos são ignorados na tela e não mudam. "+ Novo recado" desce para baixo do título, com 44 px de altura, e cola o rascunho no início da grade (o `POST` leva `position: 0`; `x` e `y` são o primeiro espaço livre de um mural de 60rem). A dica vira "Toque num recado para editar; a ordem muda pelo ⋯.".**
  Por quê: no celular não cabe o mural livre e o dedo não arrasta com precisão (mexer o dedo é rolar a página); no tablet sem mouse os recados soltos não poderiam ser mexidos; a ordem do HTML igual à da grade faz o Tab e o leitor de tela seguirem o que se vê.

- **Na grade, o ⋯ troca "Mover para frente" e "Tamanho" por "Mover para o início", "Subir" e "Descer" (desabilitados nas pontas, nunca escondidos), seguidos de "Mudar cor" e "Excluir". Mover muda a ordem na hora (sem subir a camada), chama `POST /api/notes/:id/move`, deixa o foco no ⋯ e o leitor de tela ouve "Recado movido para o início", "para cima" ou "para baixo"; se o servidor recusar, a ordem volta e um `role="alert"` cita o recado. Medidas de toque: ⋯ de 44x44 px numa faixa de cola de 2,5rem, cores de 44 px, botões da barra e itens do menu com 44 px de altura; o painel do ⋯ abre a partir da borda do recado que fica para dentro da janela (a esquerda na primeira coluna, a direita na segunda) e a barra de edição quebra a linha e encosta no mesmo lado.**
  Por quê: a ordem é o que a grade mostra, então ela é o que se mexe; o item desabilitado mostra que a ponta foi alcançada sem o menu mudar de forma; 44 px é o alvo de toque do resto do app no celular; o painel e a barra encostados no lado de dentro nunca passam da borda da janela.

## Componentes de base

- **Botões, campos, caixa de seleção e avisos vêm de `apps/web/src/components/ui/`: `Button` (variantes `add`, `filter`, `ghost`, `destructive`; tamanho `icon`), `Input`, `Select`, `Textarea`, `Checkbox` e `Alert` (`data-slot` em cada um; o papel do aviso vem da prop `role`). Eles dão borda, raio, cor e fundo; o `todos.css` guarda só o que é da tela (layout, foco, toque, hover, `:active`). Não repita no CSS o que a utilidade do componente já declara.**
  Por quê: o estilo fica numa fonte só; regra sem camada vence a utilidade do Tailwind, então uma declaração repetida no CSS esconde uma mudança feita no componente.
  <!-- TESTE-12 -->

## Superfícies

- **Dois temas, escuro e claro, só com as seis cores da paleta, puras, sem misturas: `#17151C` quase preto, `#292531` ameixa escuro, `#45404F` ameixa médio, `#716879` lilás acinzentado, `#AAA2B3` lilás claro, `#E2DDE7` lavanda. Escuro: fundo da página e do cartão principal `#17151C` (`--color-backdrop`); faixa de dias, Semana, Mês, busca, raias, cartões, campos, diálogo e painel em `#292531` (`--color-surface`); hover, cabeçalho das raias e separador da barra lateral `#45404F`; divisórias `#716879`. No Dia as tarefas ficam direto sobre o fundo, sem bloco, borda nem sombra no cartão.**
  Por quê: o dono escolheu esta paleta e pediu só as seis cores, puras (uma versão com tons misturados foi recusada); o fundo único deixa a lista leve e o escuro é o padrão de quem não escolheu e o sistema não pede claro.
  <!-- dono, TESTE-13 -->
- **Tema claro com as mesmas seis cores, papéis invertidos: página, cartões, campos e menus em `#E2DDE7`; raias, faixa de dias, diálogo, painel e hover em `#AAA2B3`; texto `#17151C` (13,6:1 na página, 7,4:1 na raia), secundário `#292531` (6,1:1 na raia), placeholder, ícones e bordas de controle `#45404F` (4,1:1 na raia), divisórias `#716879`, foco `#292531`. Selecionado (item ativo, Dia/Semana/Mês, dia aberto, filtro marcado, Adicionar): bloco `#292531` com texto `#E2DDE7` (11,2:1), borda da própria cor. Erro: texto `#482B29` sobre `#FFAAA0` a 35% no branco (fora da paleta).**
  Por quê: com só seis cores puras, o lavanda é o único tom claro o bastante para página e cartões, e o lilás claro separa as superfícies. O vermelho do erro é a única cor de fora nas superfícies e textos, para o erro continuar parecendo erro (o acento lilás vivo de "Cor" fica só em detalhes). Sem tom quente na paleta, o selecionado se marca por luminância: o bloco mais escuro no claro, o mais claro no escuro.
  <!-- dono -->
- **Escolha do tema no cabeçalho, à direita do status da API: um botão só com o ícone (Sol, Lua ou Monitor do lucide, nome acessível "Tema: Claro/Escuro/Sistema") abre o `MenuButton` com Claro, Escuro e Sistema (botões `aria-pressed`, o escolhido no bloco selecionado). Padrão: Sistema (segue `prefers-color-scheme`, também com a página aberta). A escolha vale na hora, fica no `localStorage` (`tema`) e um script no `<head>` (`lib/theme.ts`) põe `data-theme` no `<html>` antes da primeira pintura; o `<html>` tem `suppressHydrationWarning`. Cores só por tokens: o claro é o bloco `:root[data-theme="light"]` do `globals.css`, que redefine os mesmos tokens.**
  Por quê: sem o script o tema errado piscaria a cada carregamento; tokens únicos garantem que nenhum componente fique com a cor de um tema só.
  <!-- dono -->
- **Hover da linha no Dia: tom discreto (`--color-ink` a 8% sobre `--color-backdrop`). Semana, Mês, busca e menus seguem com `--color-surface-hover`.**
  Por quê: um hover em bloco destoava das linhas sem fundo sobre o fundo da página; o tom leve mantém texto e ícones acima de AA.
  <!-- dono, TESTE-13 -->
- **Cantos de 6 px (`--radius-sm`) em controles, tarefas da Semana e painéis; no Dia as linhas são retas (ver "No Dia, as linhas ficam coladas" acima). Pílula (`999px`) só nos selos de importância.**
  Por quê: um raio só deixa a interface coesa; a pílula marca o selo como coisa diferente de um botão.
  <!-- dono -->
- **O cartão principal não tem margem lateral própria no celular (≤ 480 px): a margem fica só na página.**
  Por quê: o cartão tem a cor do fundo, então a margem dele era espaço morto que tirava ~20 px da lista.
  <!-- revisão 2026-12 -->

## Cor

- **Texto `#E2DDE7` (`--color-ink`, 13,6:1 no fundo); secundário, placeholder, ícones e bordas de controle `#AAA2B3` (6,1:1 na superfície); selecionado: bloco `#AAA2B3` com texto `#17151C` (7,4:1), hover `#E2DDE7`; foco lilás vivo `#B79CF0` (ver "Acento lilás vivo"). Erro `#FFAAA0` sobre `#482B29` (fora da paleta).**
  Por quê: paleta escolhida pelo dono, usada pura. `#716879` fica a 2,8:1 da superfície, abaixo do 3:1 de borda, por isso só serve de divisória; as bordas de controle usam `#AAA2B3`. O secundário `#AAA2B3` sobre o hover `#45404F` daria 4,06:1, abaixo de 4,5:1: por isso, em todo hover com `--color-surface-hover`, o texto inteiro (secundário incluído) vira `--color-ink` (`#E2DDE7`, 7,5:1), decisão do dono. Valores do tema escuro; os do claro estão em "Superfícies".
  <!-- dono -->
- **Acento lilás vivo, só em detalhes: uma cor fora das seis da paleta, `#B79CF0`, com papel fixo e token próprio. Escuro: anel de foco (`--color-focus`; 7,8:1 na página, 6,4:1 na superfície, 4,3:1 no hover `#45404F`), "hoje" (número e dia da semana na faixa de dias e contorno fino do dia no Mês, `--color-today`; 6,4:1), links da descrição (`--color-link`, sublinhados; 6,4:1 no painel) e contagem de cartões das raias (`--color-lane-count`, um passo mais claro, `#BFA6F2`, 4,7:1 no cabeçalho `#45404F`). Claro: só a contagem das raias usa o acento (`#B79CF0` sobre o cabeçalho escuro `#292531`, 6,4:1); foco, hoje e links ficam em `#292531`. Não entram: bloco selecionado (item ativo, Dia/Semana/Mês, dia aberto, filtro, Adicionar), caixa de seleção marcada, botões, textos, ícones, hovers, fundos e faixas.** <!-- dono, 2026-12 -->
  Por quê: o dono pediu um acento para dar contraste bonito, sem trocar a paleta, e escolheu o lilás vivo entre azul, ouro, pêssego, rosa e sálvia (o azul ficou frio e solto do ameixa; o lilás vivo é da mesma família, mais saturado, e brilha sobre o escuro). Cada uso marca "onde estou" ou "algo a notar" (foco, hoje, link, quantidade) e some quando não há nada a marcar. No claro ele fica a 1,1–1,7:1 dos fundos `#E2DDE7` e `#AAA2B3`, abaixo de 3:1; por isso ali só aparece sobre a faixa escura do cabeçalho das raias. A contagem das raias no escuro usa `#BFA6F2` porque o `#B79CF0` daria 4,3:1 no `#45404F`, abaixo de 4,5:1 de texto. O selecionado continua por luminância: no acento ele dominaria a tela e no claro não teria contraste.
- **Contraste AA sempre: texto 4,5:1 (3:1 a partir de 24 px); borda de controle, ícone funcional e foco 3:1, medidos contra o fundo sólido real, nos dois temas.** Coberto pelos testes `apps/e2e/tests/acessibilidade.spec.ts` (CA-11, escuro e claro) e `apps/e2e/tests/tema-claro.spec.ts`.
  Por quê: é o mínimo para quem enxerga pouco ou usa a tela no sol.
  <!-- dono -->
- **Importância nunca só por cor: a Alta leva ▲ (selo, faixa de dias e Mês). Estado selecionado leva uma marca (✓ no filtro).**
  Por quê: quem não distingue cores precisa de outro sinal.
  <!-- dono -->
- **Use os tokens de `:root`, não hex solto.** (Ainda há hex soltos no botão Detalhes e no painel de edição, `#7b8498`, `#8791a6`, `#262b3c`, e `#111` nas opções do select: virar token é trabalho pendente.)
  Por quê: a paleta muda num lugar só.
  <!-- revisão 2026-12 -->

## Tipografia

- **Fonte do sistema estilo Apple: `-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "Segoe UI", sans-serif` (`--font-ui`).**
  Por quê: a fonte do sistema já traz o ajuste óptico e de espaçamento de cada tamanho.
  <!-- dono -->
- **Peso máximo 600. Nunca `font-bold`, `700` ou `750`.**
  Por quê: decisão do dono; hierarquia vem de tamanho e cor, não de peso pesado. (A revisão trocou os 700/750 que sobravam nos botões e no Salvar.)
  <!-- dono -->
- **Rodapé do painel de detalhes em 11 px (`0.86rem`), rótulos e valores no mesmo tamanho e peso.**
  <!-- dono -->
- **Pendente de decisão do dono: a descrição do painel está em 14,4 px (`1.125rem`) e a spec pedia 12 px. Não mude sem a decisão.**
  <!-- dono, pendente -->
- **Texto em caixa-alta pequena (dias da semana na faixa e no Mês) leva `letter-spacing: 0.04em`.**
  Por quê: letras maiúsculas pequenas ficam grudadas sem espaçamento positivo.
  <!-- revisão 2026-12 -->
- **Contagens visíveis usam `toLocaleString('pt-BR')` (1.284, não 1284) e `font-variant-numeric: tabular-nums`.**
  Por quê: separador de milhar do português e números que não pulam de largura.
  <!-- revisão 2026-12 -->

## Espaçamento e layout

- **Barra única no topo (Dia/Semana/Mês e os menus de mês/ano e Filtros), faixa de dias, campo de nova tarefa em destaque e lista larga (~1200 px, `94rem`).**
  <!-- dono -->
- **Controles da mesma linha têm a mesma altura (~45 px no formulário e na faixa; `2.55rem` na barra).**
  Por quê: alturas diferentes lado a lado parecem desalinhadas.
  <!-- dono -->
- **Setas dos selects a 0,9rem da borda direita (seta própria, `padding-right: 2.6rem`).** Se o texto não couber, alargue o select ou deixe-o descer de linha; não aproxime a seta.
  Por quê: a seta nativa ficava colada na borda.
  <!-- dono -->
- **A ordem do HTML é a ordem visual (e a do Tab). Nunca reordene com `order`, `grid-area`/`grid-row` explícitos ou `display: contents`.** No celular a barra quebra em linhas na ordem do HTML: Dia/Semana/Mês na largura toda e, abaixo, os dois menus.
  Por quê: quem navega por teclado ou leitor de tela segue o HTML; se a tela mostra outra ordem, o foco "pula". A revisão tirou o `display: contents` que reordenava a barra no celular.
  <!-- dono (regra da tarefa) + revisão 2026-12 -->
- **Lista do Dia compacta: título da tarefa em `1.125rem` (≈ 14,4 px; o e2e de acessibilidade exige ao menos 14 px), respiro vertical da linha `0.55rem` (≈ 7 px), gap entre título e selo `0.25rem`, altura mínima `3rem`. A caixa de seleção continua com 24 px.**
  Por quê: com 16 px e 11 px de respiro a lista ocupava espaço demais; a caixa mantém o tamanho para não perder alvo de clique.
  <!-- dono, 2026-12-15: "compacte um pouquinho mais essa lista e diminua um pouquinho a fonte das tarefas" -->
- **A linha da tarefa é uma grade `caixa | título | ações` (`grid-template-columns: auto minmax(0, 1fr) auto`). O título fica sempre na coluna flexível; selo de atraso e painel de detalhes ficam embaixo, a partir da coluna do título.** Na Semana (coluna estreita) as ações descem para baixo do título.
  Por quê: com `flex-wrap`, um título longo ia para uma linha sozinho, separado da caixa e das ações; na Semana, o título ficava com ~20 px e quebrava letra por letra. No HTML, as ações vêm logo depois do título e antes do selo de atraso, para a ordem do HTML ser a visual.
  <!-- revisão 2026-12 -->
- **O título da tarefa é texto direto do `<li>` (sem `<span>`).** Agrupe outros elementos se precisar (como `.todo-actions`), não o título.
  Por quê: o teste CA-3 lê o título pelos nós de texto diretos do item.
  <!-- revisão 2026-12 -->
- **Textos longos quebram (`overflow-wrap: anywhere`), não são cortados: título da tarefa, descrição, mensagens de erro. A descrição rola dentro do painel (até 70% da altura da tela) com o rodapé fixo.**
  Por quê: o título identifica a tarefa e precisa aparecer inteiro.
  <!-- revisão 2026-12 (conferido com título de 200 caracteres e descrição de 50.000) -->

## Movimento

- **Toda animação some com `prefers-reduced-motion: reduce`.** Coberto pelo teste CA-10.
  <!-- dono -->
- **Resposta ao apertar, não ao soltar: botões têm `:active` com `scale(0.97)` em 100 ms `ease-out`.**
  Por quê: o retorno no toque (e não no clique completo) faz o controle parecer imediato.
  <!-- revisão 2026-12 -->

## Interação

- **Foco de uma linha só: contorno de 2 px `--color-focus` sobre a borda (transparente) do campo (`outline-offset: -1px`), como no campo de nova tarefa.**
  Pendente: o resto dos controles ainda usa contorno de 3 px afastado (`outline-offset: 2–3px`). Unificar é decisão do dono (a regra vale para todos ou só para campos?).
  <!-- dono -->
- **Excluir tarefa é só a lixeira da linha (no Dia, ao lado de Detalhes, sempre à vista, fantasma e vermelha no hover). Abre uma confirmação por tarefa (`alertdialog` "Excluir esta tarefa?", foco em Cancelar, Esc cancela): com o painel de Detalhes aberto, no rodapé dele, no lugar de Editar; fechado, logo abaixo da linha, alinhada à direita (sob as ações da linha). O painel não tem botão Excluir próprio.**
  Por quê: a exclusão pede confirmação, e o aviso seguinte oferece Desfazer por um tempo curto (regra abaixo); com botão no painel e lixeira, a tela tinha três "Excluir" e duas confirmações podiam abrir juntas.
- **Depois de excluir, o aviso "Tarefa excluída." (`role="status"`, acima da lista) traz um botão de texto Desfazer. Só a última exclusão pode ser desfeita (outra substitui o aviso). O aviso some em 8 s, mas hover ou foco dentro dele pausam o relógio e, ao sair, ele recomeça com 8 s inteiros; some de qualquer jeito 50 s depois da exclusão. Falha ao desfazer: `role="alert"` no próprio aviso (rede/5xx mantêm o botão; 4xx encerra o aviso).**
  Por quê: a exclusão é lógica e o servidor só restaura por 60 s; o teto de 50 s deixa folga para relógio e latência, para nunca oferecer um Desfazer que o servidor recusaria. A pausa evita o aviso sumir enquanto a pessoa lê ou chega ao botão. O botão é fantasma na cor de destaque (contraste AA, alvo de 36 px) para não competir com a lista.
  <!-- TESTE-9 -->
- **Estados de hover só dentro de `@media (hover: hover) and (pointer: fine)`.**
  Por quê: no toque, o navegador aplica o `:hover` no primeiro toque e ele gruda até tocar em outro lugar.
  <!-- revisão 2026-12 -->
- **Campos, selects e textareas com 16 px ou mais em telas de toque (`@media (pointer: coarse)`), inclusive os selos de importância. Nunca use `maximum-scale=1` nem `user-scalable=no`.**
  Por quê: abaixo de 16 px o iOS dá zoom na página ao focar o campo e não volta. Travar o zoom é falha de acessibilidade.
  <!-- revisão 2026-12 -->
- **Alvos de toque: selo e botão Detalhes com 32 px no toque; botões do painel com 36 px. Nunca menos de 24 px. Controles escondidos com `opacity: 0` só valem para mouse (hover): no toque, nada fica invisível e tocável ao mesmo tempo.**
  Por quê: 24 px é o mínimo da WCAG 2.5.8; 32–36 px cabe na linha sem espremer o título no celular.
  <!-- revisão 2026-12 -->
- **Base de toque global: `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` nos controles e `user-select: none` só em botões (nunca no `body`).**
  Por quê: tira o lampejo cinza e a espera do toque duplo; o texto das tarefas continua selecionável.
  <!-- revisão 2026-12 -->
- **Viewport com `viewport-fit=cover` e o conteúdo afastado com `env(safe-area-inset-*)`; `theme-color` igual ao `--color-backdrop` de cada tema (`#17151C` escuro, `#E2DDE7` claro); altura com `dvh` (e `vh` de reserva).**
  Por quê: sem isso o conteúdo encosta no entalhe ou some sob a barra do navegador, e `100vh` passa da tela visível no celular.
  <!-- revisão 2026-12 -->
- **Descrição em texto puro; só `http(s)` vira link (abre em nova aba com `rel="noopener noreferrer"`).**
  Por quê: segurança e previsibilidade; nada de HTML do usuário.
  <!-- dono -->
- **Remanejar tarefa por arrasto: no Dia e na Semana, segurar e mover (`> 6 px`) a própria linha da tarefa (sem alça extra) abre uma ficha flutuante compacta (`max-width: 19rem` ≈ 240 px, título em 1 linha + destino ao vivo como `→ sex, 11/12`), em vez do fantasma gigante da linha inteira; a linha original vira um slot tracejado reservado até soltar; ao soltar em outro dia, a ficha voa e encolhe até o destino (que dá um pulso discreto) e a `plannedDate` muda sem copiar (no Dia, a tela permanece no dia aberto); soltar fora ou apertar `Esc` devolve a ficha suavemente à linha.** Tudo sem movimento em `prefers-reduced-motion: reduce`, e sem interceptar o toque (`pointerType === 'touch'`) para preservar a rolagem da lista no celular.
  Por quê: o print nativo da linha de ~1200 px encobria a tela; a ficha compacta mostra o destino ao vivo, mantém o lugar reservado para cancelar sem susto e permite remanejar várias tarefas seguidas sem sair do dia aberto.
  <!-- dono, 2026-12-10 -->
- **Arrastar cartão do Kanban (mouse e toque): o cartão todo arrasta, sem alça. No mouse começa depois de 6 px; no toque, segurando o cartão por ~300 ms parado (o dedo que andar mais de 6 px antes disso é rolagem do quadro e nada começa). Ao começar, o original vira um espaço tracejado esmaecido (`data-dragging`, sinal de "pego" também no aviso `role="status"`), uma ficha com o título acompanha o ponteiro, a raia sob ele ganha contorno e o destino mostra um espaço tracejado do tamanho do cartão onde ele vai cair (acima do ponto médio de um cartão = antes dele). Soltar fora de uma raia, `Esc` ou soltar na origem devolve sem pedido. Durante o arrasto o quadro não rola com o dedo (`touchmove` cancelado, sem encaixe de rolagem): só rola sozinho com o ponteiro a menos de 48 px da borda do quadro, e a página rola perto do topo e da base da janela.** O menu ⋯ continua sendo o caminho do teclado e do leitor de tela. A agenda segue sem arrasto no toque.
  Por quê: sem alça o cartão inteiro é alvo grande (44 px) e no celular o gesto natural de rolar o quadro continua livre; segurar é o sinal de intenção, e o espaço tracejado mostra o resultado antes de soltar, como na agenda. Sem movimento reduzido há só a animação de levantar da ficha; com ele, só o estilo estático.

## Texto da interface

- **Nomes e mensagens em português; erros visíveis com `role="alert"`.** (Ver `AGENTS.md` e a skill `acessibilidade`.)
  <!-- dono -->
