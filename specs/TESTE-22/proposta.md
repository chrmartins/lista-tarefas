# Limpar concluídas: apagar de uma vez as tarefas concluídas da lista

Card: TESTE-22
Base: e85e3d75444eddb2392213e0aa1d964eb25349e8
Aprovação visual: não

## Contexto

Quem usa a lista acumula tarefas concluídas e hoje as apaga uma a uma, cada uma com a sua confirmação. O card pede um botão "Limpar concluídas" que remove todas de uma vez, com confirmação e aviso do que saiu, só quando existe ao menos uma concluída e travado no modo leitura (assinatura vencida).

## O que muda

- API: `POST /api/todos/clear-completed` com `{ ids: number[] }` (de 1 a 500 ids inteiros positivos). Exclui logicamente (`deletedAt`, a mesma regra de `DELETE /api/todos/:id`) só as tarefas da conta da sessão que estão concluídas e ainda não excluídas; o resto dos ids é ignorado, sem 404. Responde `200 { removed: Todo[] }` com as tarefas apagadas de fato. Rota nova nasce protegida (guard global) e é barrada com 402 no modo leitura.
- Contrato em `packages/contracts`: `clearCompletedSchema`, `ClearCompletedInput` e `ClearCompletedResponse`, publicados por `index.ts`.
- Web: botão fantasma "Limpar concluídas" à direita de "Minha lista", na linha da contagem, no Dia e na Semana, só quando há concluída à vista (já respeitados os filtros). O clique abre uma confirmação inline "Limpar N tarefas concluídas?" (foco em "Cancelar"); confirmar manda os ids que estavam à vista, tira as tarefas da lista e do cache (inclusive da faixa de dias e da lista de atrasadas) e mostra o aviso `role="status"` "N tarefas concluídas removidas." (singular quando 1), com o foco no campo "Nova tarefa".
- Em modo leitura o botão fica à vista e desabilitado (quando há concluída).
- `DESIGN.md`: regra nova do botão, da confirmação e do aviso (com o motivo).

## Insumos

- nenhum — o card não cita protótipo, print nem contrato; o texto do card está em `specs/TESTE-22/card.md`.

## Mudanças sensíveis

- nenhuma

## Fora do escopo

- Botão no Mês e na busca (lá a pessoa não vê a lista inteira).
- "Desfazer" pela tela (a exclusão continua restaurável por 60 s no servidor, sem caminho na interface) e endpoint de restauração em lote.
- Limpar as concluídas da conta toda, de períodos não abertos.
- Mudar o banco, o schema do Prisma ou a retenção das tarefas excluídas.

## Critérios de aceite

- **CA-1** Dado uma conta com tarefas concluídas e pendentes, quando `POST /api/todos/clear-completed` recebe os ids de duas concluídas e de uma pendente, então responde 200 com `removed` só com as duas concluídas, e elas somem de `GET /api/todos` enquanto a pendente continua lá
- **CA-2** Dado ids de uma tarefa de outra conta, de uma inexistente e de uma concluída que foi reaberta, quando o pedido chega, então nada disso é apagado, o pedido não falha e `removed` traz só o que foi apagado de fato (acréscimo)
- **CA-3** Dado um corpo inválido (sem `ids`, lista vazia, mais de 500 ids, id não inteiro, zero ou negativo), quando o pedido chega, então responde 400 e nenhuma tarefa é apagada (acréscimo)
- **CA-4** Dado uma conta em modo leitura, quando chama `POST /api/todos/clear-completed`, então responde 402 com a mensagem de assinatura e nada é apagado
- **CA-5** Dado a lista vazia ou sem nenhuma concluída, quando a tela mostra o Dia ou a Semana, então o botão "Limpar concluídas" não existe
- **CA-6** Dado ao menos uma concluída à vista no Dia ou na Semana, quando a lista carrega, então o botão aparece; no Mês, na busca ou com um filtro que esconde todas as concluídas ele não existe
- **CA-7** Dado o botão à vista, quando a pessoa clica nele, então abre a confirmação "Limpar N tarefas concluídas?" (N é a quantidade à vista) com o foco em "Cancelar"; "Cancelar" e Esc a fecham sem pedido ao servidor e devolvem o foco ao botão
- **CA-8** Dado a confirmação aberta, quando a pessoa confirma, então só os ids que estavam à vista vão ao servidor, as concluídas somem da lista (e da faixa de dias), as pendentes ficam, o botão some, aparece o aviso "N tarefas concluídas removidas." ("1 tarefa concluída removida." no singular) e o foco vai ao campo "Nova tarefa"
- **CA-9** Dado a confirmação enviada e ainda sem resposta, quando a pessoa clica de novo em confirmar, então só um pedido sai e o botão de confirmar fica desabilitado com o texto "Limpando…" (acréscimo)
- **CA-10** Dado que o servidor recusa ou a rede cai ao limpar, quando a resposta chega, então as tarefas continuam na lista, a confirmação continua aberta com um `role="alert"` com o motivo, e confirmar de novo funciona
- **CA-11** Dado a lista ainda carregando ou o erro ao carregar as tarefas, quando a tela é mostrada, então o botão "Limpar concluídas" não existe (carregando e erro de carga)
- **CA-12** Dado uma conta em modo leitura com concluída à vista, quando a lista aparece, então o botão existe e está desabilitado, e clicar não abre confirmação nem faz pedido
- **CA-13** Dado a jornada de quem usa a lista, quando conclui duas tarefas, limpa as concluídas e confirma, então o aviso diz quantas saíram e a pessoa vê só as pendentes (inclusive após recarregar a página)
- **CA-14** O botão "Limpar concluídas" tem destaque (texto na cor normal e borda fina, não um texto cinza solto), fica afastado da contagem "N tarefas" e à direita de "Minha lista", sempre à vista (também no toque, com 44 px); desabilitado em modo leitura usa texto `--color-muted` e `cursor: not-allowed`, sem `opacity` (visual)

## Decisões do desenvolvedor

- Escopo: só as concluídas à vista no Dia ou na Semana, respeitando os filtros; sem botão no Mês nem na busca.
- API em lote: `POST /api/todos/clear-completed` com `{ ids }` (máx. 500), ignora o que não é da conta ou não está concluído, responde `{ removed }`, reaproveita a exclusão lógica.
- Confirmação inline como a da lixeira da tarefa ("Limpar N tarefas concluídas?", foco em "Cancelar", Esc cancela).
- ~~Botão fantasma "Limpar concluídas" à direita de "Minha lista", sempre à vista, 44 px no toque, só com concluída à vista.~~ Substituída em 2026-12-22 pelo ajuste abaixo (o botão cinza não foi percebido no localhost).
- Ajuste (2026-12-22): "não achei nenhum botão de limpar", e a contagem "1 tarefa" ficava colada no botão. O botão passa a ter destaque: texto na cor normal e borda fina, afastado da contagem, no mesmo lugar (à direita de "Minha lista"), 44 px no toque, só com concluída à vista. Desabilitado (modo leitura) continua `--color-muted`, `cursor: not-allowed`, sem `opacity`.
- Aviso `role="status"` "N tarefas concluídas removidas." (singular com 1), some em 8 s com pausa por hover ou foco; só a contagem, sem títulos.
- Sem "Desfazer" nesta entrega.
- Modo leitura: botão à vista e desabilitado (não some); a API barra com 402 e a rota entra na tabela de escritas do teste de modo leitura.
- Foco depois de limpar: campo "Nova tarefa".

## Decisões tomadas sem consulta

- Vazio: sem concluídas o botão não existe; a lista vazia mantém "Nenhuma tarefa ainda".
- Carregando e erro de carga: sem botão; no envio, o botão de confirmar fica desabilitado e diz "Limpando…".
- Erro ao limpar: tarefas ficam, a confirmação continua aberta com `role="alert"`; 402 relê a conta como as outras escritas.
- Lista de ids vazia é 400 (a tela nunca a envia); o limite de 500 cobre uma semana cheia.
- Aviso novo no `use-notice.ts` (`kind: 'cleared'`), sem "Desfazer" e sem teto de 50 s (esse é só do aviso desfazível).
- Uma spec só; sem telas (screenshots) e sem aprovação visual.
