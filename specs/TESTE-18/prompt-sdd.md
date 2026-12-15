/sdd TESTE-18 — Tela "Mural" (recados em post-its)

## Objetivo
Criar a tela "Mural": um mural de recados onde a pessoa cola post-its coloridos com lembretes, ideias e recados que não são tarefas nem cartões do Kanban. É o terceiro item do menu lateral (Tarefas, Kanban, Mural), na rota `/mural`.

## O desenho já está aprovado
Parta do protótipo aprovado pelo dono em `specs/TESTE-18/prototipo/`:
- `mural.html` (abrir no navegador; parâmetros `?tema=claro`, `?editar=2`, `?menu=3`);
- `LEIAME.md` com todas as decisões;
- capturas `cap-*.png` (temas, celular) e `int-*.png` (editar, menu, arrastar, novo, redimensionar).

Não redesenhe: implemente o protótipo (variante B) no app real, com os componentes, tokens e padrões que já existem. Se algo do protótipo conflitar com o DESIGN.md ou com o código, pergunte antes de mudar.

## Comportamento esperado

### Tela e moldura
- Item "Mural" na barra lateral, depois de "Kanban", com `aria-current="page"` quando ativo; rota `/mural` no App Router.
- Título "Mural" e, na mesma linha à direita, o botão fantasma "+ Novo recado" (igual ao "+ Novo cartão" do Kanban). No celular o botão desce para baixo do título, com alvo de 44 px.
- O mural é um painel em `--color-surface`, sem borda, raio de 6 px, com pontos sutis de fundo; a área cresce para baixo se um recado passar do fim.
- Estados de carregando, vazio ("Nenhum recado ainda" com o caminho para criar) e erro, no padrão das outras telas.

### Recados (post-its)
- Cores (variante B, exceção consciente à regra "só as seis cores da paleta", valendo só para o papel dos recados): Amarelo `#EFE3AC`, Rosa `#F0CAD6`, Menta `#C5E4D4`, Céu `#C6D8EE`, Pêssego `#F3D0B8`; texto sempre `#17151C` (12:1 ou mais); mesma cor nos dois temas. Viram tokens no `globals.css` (nada de hex solto fora dos blocos de tokens).
- Cada recado é um `article` com o texto como nome acessível; faixa de cola no topo (o próprio papel 7% mais escuro) com o botão ⋯ "Ações do recado"; leve rotação ±2° e sombra suave.
- Texto de até 280 caracteres; o que não cabe é cortado na borda do papel.

### Desktop (mouse, largura ≥ 768 px)
- Arrastar o recado para qualquer lugar do mural, começando depois de 6 px (reaproveite `lib/drag.ts`); ao arrastar a rotação some, a sombra cresce e o recado vem para a frente. A posição fica salva.
- Redimensionar puxando a alça do canto inferior direito (três riscas, sempre à vista, 24x24 px, `nwse-resize`), livre, de 10x8 a 28x24rem, sem passar da borda direita do mural; puxar a alça não move nem abre a edição. O tamanho fica salvo.
- A alça é um botão focável "Redimensionar recado": setas mudam o tamanho em 1rem (Shift, 4rem), e o novo tamanho é anunciado num `aria-live` ("Recado com 16 por 12").
- O ⋯ tem "Mover para frente", "Mudar cor" (as cinco cores, `aria-pressed` e ✓), "Tamanho" (Pequeno 11x11, Médio 14x14, Grande 20x18, o atual marcado) e "Excluir".
- Recado maior pode cobrir os vizinhos; fica por cima o último mexido (camada salva).

### Edição
- Clicar no recado edita o texto ali mesmo; uma barra logo abaixo (faixa escura `--color-lane-header`, texto `--color-lane-header-ink`) traz as cinco cores, "Excluir" e "Pronto".
- Esc, Ctrl/⌘+Enter, "Pronto" ou clicar fora fecham e salvam; recado que fica vazio é descartado.
- "+ Novo recado" cria um recado vazio já em edição, no primeiro espaço livre, e a tela rola até ele (no celular, no início da grade).

### Excluir
- Sem confirmação: o recado some na hora e aparece "Recado excluído." com "Desfazer" por 8 s (`role="status"`). Desfazer traz o recado de volta com posição, tamanho, cor e camada.

### Celular (até 767 px ou toque)
- Grade de 2 colunas, recados quadrados do tamanho da grade, sem rotação, sem arrasto livre e sem a alça; o tamanho escolhido no desktop é ignorado na tela, mas continua guardado.
- O ⋯ troca "Mover para frente" e "Tamanho" por "Mover para o início", "Subir" e "Descer" (desabilitados nas pontas, nunca escondidos); a ordem da grade fica salva.

### Acessibilidade e temas
- Foco visível em tudo; nomes acessíveis em todos os botões; depois de mover/excluir/desfazer, o foco vai para um lugar previsível (o ⋯ do recado ou o "+ Novo recado").
- Contraste AA nos dois temas para a moldura e controles; texto dos recados 4,5:1 ou mais sobre cada cor; a alça 3:1 sobre o papel.
- Funciona nos temas escuro e claro, só com os tokens existentes mais os tokens novos das cores dos recados.

## API e dados
- Modelo novo no Prisma (migração commitada), por exemplo `Note`: `id`, `text` (até 280), `color` (enum das cinco cores), posição `x`/`y`, tamanho `width`/`height`, camada `z`, ordem do celular `position`, `createdAt`/`updatedAt`. Escolha e justifique a unidade de posição e tamanho (ex.: rem, para não depender da largura da tela) e o que acontece num mural mais estreito que a posição salva.
- Endpoints REST no padrão do módulo de kanban: listar, criar, atualizar (texto, cor, posição, tamanho, camada) e excluir; o "Desfazer" pode recriar o recado ou adiar o DELETE, decida e justifique.
- Validação no service (texto, cor da lista, limites de tamanho, números finitos); erros com exceções Nest; tipos de request/response em `@lista-tarefas/contracts`.
- Atualizações otimistas na web, com reversão e aviso de erro visível se o servidor recusar.

## Organização do código
- Domínio novo `apps/web/src/domains/mural/` (subpastas por assunto, `index.ts`, `mural.css` começando com `@reference "tailwindcss/theme.css";`), seguindo `domains/estrutura.test.ts`; reaproveite `components/menu-button`, `components/ui` e `lib/drag.ts`; o que servir a mais de um domínio sobe para `components/` ou `lib/`.
- Atualize o `DESIGN.md` com as regras do Mural (cada uma com o porquê), incluindo a exceção de cor dos recados e o Desfazer no lugar da confirmação.

## Testes (um por critério de aceite)
- API: testes HTTP de criar, listar, atualizar e excluir, com as validações (texto vazio ou longo, cor inválida, tamanho fora do limite).
- Web (Vitest): criar, editar, mudar cor, excluir e desfazer, menu ⋯ pelo teclado, redimensionar pelas setas, estados de carregando/vazio/erro.
- E2E (Playwright): arrastar e redimensionar com o mouse e ver que sobrevive à recarga; excluir e desfazer; celular a 375 px com a grade e o reordenar pelo ⋯; contraste AA nos dois temas (incluindo o texto sobre cada cor de recado).

## Fora deste card
Mover o recado pelas setas do teclado, transformar recado em tarefa ou cartão, mural maior que a tela (zoom ou rolagem 2D), prazo, fixar, busca, esmaecido no texto cortado.

## Antes de começar
O TESTE-17 precisa estar fechado e na `main`. Crie o branch `release/TESTE-18` a partir da `main` atualizada.
