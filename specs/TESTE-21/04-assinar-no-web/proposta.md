# Assinar, gerenciar e a volta da Stripe no web

Card: TESTE-21
Base: 73c09c39c8f057ca62c1f0d9d13104f04b25b49c
Aprovação visual: não

## Contexto

A pessoa vê a situação no menu da conta, assina, gerencia e volta da Stripe para o Fluxo.

## O que muda

- `domains/conta/`: texto da situação e botões no menu (barra lateral e gaveta), aviso de pagamento pendente, chamadas de checkout e portal.
- Página `app/assinatura` (`?retorno=ok|cancelado`).

## Fora do escopo

- Aviso do modo leitura e controles desabilitados (05). Ver 01.

## Critérios de aceite

- **CA-1** Dado cada situação, quando o menu da conta abre, então mostra "Grátis até dd/mm", "Assinatura ativa · renova em dd/mm", "Pagamento pendente: atualize o cartão", "Assinatura cancelada · acesso até dd/mm" ou, em `leitura`, "Período grátis encerrado" (sem assinatura) ou "Assinatura encerrada"
- **CA-2** Dado uma conta `isento`, quando o menu abre, então não há texto de cobrança nem botões de assinatura
- **CA-3** Dado uma conta `gratis` ou em `leitura`, quando clica em "Assinar por R$ 9,90/mês" no menu, então o checkout é pedido e a página vai à URL recebida; `ativa`, `pendente` e `cancelando` não veem "Assinar"
- **CA-4** Dado uma conta com assinatura (`ativa`, `pendente`, `cancelando`), quando clica em "Gerenciar assinatura", então a página vai à URL do portal
- **CA-5** Dado um pedido de checkout ou portal em andamento, quando há novo clique, então sai um pedido só; na falha (503, rede) aparece a mensagem junto do botão, que volta a funcionar; no 409 a situação é lida de novo (acréscimo)
- **CA-6** Dado uma conta `pendente`, quando abre qualquer página do app, então há um aviso no topo do conteúdo "Pagamento pendente: atualize o cartão" com "Gerenciar assinatura" (acréscimo)
- **CA-7** Dado a volta com `?retorno=ok`, quando a situação ainda não mudou, então mostra "Confirmando pagamento…" e consulta `eu` a cada 2 s; quando vira `ativa` (ou `pendente`/`cancelando`), mostra "Assinatura confirmada." e o link "Voltar ao app"
- **CA-8** Dado 30 s sem confirmação (também com `eu` falhando), quando o prazo vence, então mostra "Ainda não recebemos a confirmação. Ela pode levar alguns minutos." com "Voltar ao app" e para de consultar
- **CA-9** Dado a volta com `?retorno=cancelado`, quando a página abre, então mostra "Assinatura não concluída. Nada foi cobrado." e "Voltar ao app", sem erro e sem consultar em repetição
- **CA-10** Dado a página de volta e os botões nos dois temas, quando vistos no desktop e no celular, então seguem os tokens do app, com "Gerenciar assinatura" em destaque quando `pendente` (visual)

## Decisões do desenvolvedor

- Onde ficam os botões e os textos do menu (card).
- Aviso de `pendente`, página de volta sem cabeçalho nem menu e textos da volta: aprovados (ver 01).

## Decisões tomadas sem consulta

- Assinar e gerenciar não pedem confirmação: nada é cobrado antes da tela da Stripe.
- "Voltar ao app" leva a `/tarefas`; a página não redireciona sozinha.
- A situação é lida de novo a cada troca de página (para o "na próxima navegação" do card).
- O CA-8 do TESTE-20 em `menu-da-conta.test.tsx` muda: quem decide grátis ou encerrado passa a ser a `situacao` do servidor, e o texto encerrado perde a data (card).
- A trava do pedido de checkout/portal mora no cache do React Query: o botão do menu e o do aviso dividem o mesmo estado.
- A trava não é provável em jsdom (o botão desabilitado já barra o segundo clique); o teste do CA-5 prova o desabilitado e o pedido único juntos.
- `retorno` ausente ou desconhecido: a página mostra só o título e "Voltar ao app".

## Direção visual

- **Referências:** nenhuma; mantém o atual (tokens, `Button`, `Alert`), dois temas.
- **Menu:** texto em `--color-muted`, o botão de assinatura embaixo dele e "Sair" por último; 44 px no toque. Destaque = bloco `--color-primary`; os demais fantasmas.
- **`/assinatura`:** sem cabeçalho nem barra lateral, cartão centralizado igual ao de `/entrar` (marca, título "Assinatura", mensagem, link). Celular: o mesmo cartão na largura toda.
