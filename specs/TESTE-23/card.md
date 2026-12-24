TESTE-23
Configurar o Resend para envio de e-mail transacional

Contexto: a API ainda não envia e-mail. A recuperação de senha (card seguinte) precisa disso. Este card entrega só a infraestrutura de envio, sem nenhuma tela e sem nenhum fluxo de produto.

O que fazer:
- Um módulo de e-mail na API (apps/api/src/email/), seguindo o padrão de gateway e config que já existe em apps/api/src/assinatura (stripe.gateway.ts e config.ts): uma interface de envio, uma implementação com o Resend e a leitura da configuração.
- Variáveis de ambiente: RESEND_API_KEY e EMAIL_FROM (remetente). Documentar as duas no .env.example, sem valor real.
- Sem as variáveis, a API sobe normalmente, como já acontece sem as da Stripe. Nesse caso o envio não falha a requisição: registra um aviso no log e devolve "não enviado". Nunca escrever o conteúdo do e-mail nem a chave no log.
- Um método de envio com assunto, texto e HTML, que devolve se foi enviado ou não. Erro do Resend (chave inválida, limite, rede) é capturado e vira "não enviado", sem derrubar quem chamou.
- A chave nunca vai ao navegador nem ao pacote contracts.

Critérios de aceite:
- Com RESEND_API_KEY e EMAIL_FROM definidos, enviar um e-mail chama o Resend com remetente, destinatário, assunto e corpo corretos.
- Sem uma das duas variáveis, a API sobe e o envio devolve "não enviado" sem chamar o Resend.
- Erro do Resend não propaga exceção: devolve "não enviado" e registra o aviso sem a chave nem o corpo.
- A configuração lida das variáveis recusa EMAIL_FROM vazio ou mal formado.

Fora de escopo: qualquer tela, qualquer rota nova, fila de reenvio, template bonito, domínio e DNS no painel do Resend.

Regras de teste:
- Nenhum teste envia e-mail de verdade nem usa a chave real: o cliente do Resend é substituído por um falso (como o stripe.gateway.spec.ts faz com a Stripe).
- A dependência "resend" é nova: pergunte-me antes de instalar, com o motivo e a alternativa (chamar a API HTTP do Resend com fetch, sem dependência).

Insumos: nenhum (a documentação do Resend é pública e não muda o escopo).
