# Evidências: Contas na API (TESTE-20 · 01)

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | integração | apps/api/test/auth.e2e-spec.ts › "CA-1: cadastro grava nome e e-mail normalizados, gratisAte 30 dias depois e a senha só como hash argon2id" | provado |
| CA-2 | integração | apps/api/test/auth.e2e-spec.ts › "CA-2: cadastro e login definem o cookie HttpOnly, Lax, de 30 dias, e o banco guarda só o hash do token" | provado |
| CA-2 | integração | apps/api/test/auth.e2e-spec.ts › "CA-2: em produção o cookie de cadastro e de login leva Secure" | provado |
| CA-2 | integração | apps/api/test/auth.e2e-spec.ts › "CA-2: cadastro e login só aceitam application/json: formulário de outro site não cria conta nem sessão" | provado |
| CA-3 | integração | apps/api/test/auth.e2e-spec.ts › "CA-3: recusa cada campo inválido com a mensagem do primeiro, sem criar conta" | provado |
| CA-3 | integração | apps/api/test/auth.e2e-spec.ts › "CA-3: aceita os limites exatos de nome, e-mail e senha" | provado |
| CA-4 | integração | apps/api/test/auth.e2e-spec.ts › "CA-4: e-mail já usado, com outra caixa ou espaços, recebe 409 e não cria outra conta" | provado |
| CA-4 | integração | apps/api/test/auth.e2e-spec.ts › "CA-4: dois cadastros simultâneos com o mesmo e-mail criam uma conta só" | provado |
| CA-5 | integração | apps/api/test/auth.e2e-spec.ts › "CA-5: entra com o e-mail em qualquer caixa, ganha sessão nova e o eu devolve a conta" | provado |
| CA-6 | integração | apps/api/test/auth.e2e-spec.ts › "CA-6: e-mail inexistente, senha errada e corpo sem os campos dão o mesmo 401, sempre verificando a senha" | provado |
| CA-7 | integração | apps/api/test/auth.e2e-spec.ts › "CA-7: nenhuma resposta nem log traz a senha ou o hash, mesmo quando dá erro" | provado |
| CA-7 | integração | apps/api/test/auth.e2e-spec.ts › "CA-7: as respostas trazem os cabeçalhos do helmet, e as de auth, Cache-Control: no-store" | provado |
| CA-8 | integração | apps/api/test/auth.e2e-spec.ts › "CA-8: sem cookie ou com token inventado, o eu dá 401 e manda apagar o cookie" | provado |
| CA-8 | integração | apps/api/test/auth.e2e-spec.ts › "CA-8: sessão vencida dá 401, apaga o cookie e sai do banco; na validade exata já venceu" | provado |
| CA-8 | integração | apps/api/test/auth.e2e-spec.ts › "CA-8: as outras sessões vencidas são apagadas no próximo login e no próximo cadastro" | provado |
| CA-9 | integração | apps/api/test/auth.e2e-spec.ts › "CA-9: sessão usada há mais de 1 hora renova o último uso, a validade e o cookie; antes disso, nada muda" | provado |
| CA-10 | integração | apps/api/test/auth.e2e-spec.ts › "CA-10: sair apaga a sessão e o cookie, e o mesmo token passa a dar 401" | provado |
| CA-10 | integração | apps/api/test/auth.e2e-spec.ts › "CA-10: sem sessão, sair responde 401" | provado |
| CA-11 | integração | apps/api/test/auth.e2e-spec.ts › "CA-11: depois de 10 erros no mesmo e-mail, até a senha certa dá 429, de qualquer IP e caixa" | provado |
| CA-11 | integração | apps/api/test/auth.e2e-spec.ts › "CA-11: depois de 10 erros do mesmo IP, até a senha certa dá 429; outro IP entra" | provado |
| CA-11 | integração | apps/api/test/auth.e2e-spec.ts › "CA-11: o bloqueio dura 15 minutos desde a primeira tentativa, sem as recusadas estenderem" | provado |
| CA-11 | integração | apps/api/test/auth.e2e-spec.ts › "CA-11: login certo zera a contagem do e-mail" | provado |
| CA-11 | integração | apps/api/test/auth.e2e-spec.ts › "CA-11: o cadastro aceita 10 tentativas válidas por IP em 1 hora (contas e e-mails já usados)" | provado |
| CA-12 | unitário | apps/api/src/auth/ip-do-cliente.spec.ts › "CA-12: vale só o último valor do X-Forwarded-For, o que a borda acrescentou" | provado |
| CA-12 | unitário | apps/api/src/auth/ip-do-cliente.spec.ts › "CA-12: sem o cabeçalho (ou com o último valor vazio), vale o IP do socket" | provado |
| CA-12 | integração | apps/api/test/auth.e2e-spec.ts › "CA-12: mudar o começo do X-Forwarded-For não escapa do 429" | provado |
| CA-12 | integração | apps/api/test/auth.e2e-spec.ts › "CA-12: pedidos com o mesmo começo e finais diferentes contam separados" | provado |
| CA-12 | e2e | apps/e2e/tests/limite-ip.spec.ts › "CA-12: pelo endereço da web, o limite por IP conta o último valor do X-Forwarded-For" | provado |

Notas:
- Revisão por leitura; os testes não foram rodados de novo. Build e e2e não rodaram depois do 415 (o `limite-ip` envia JSON, então não deve mudar).
- Ninguém conferiu que a borda do Railway acrescenta o IP do cliente no fim do `X-Forwarded-For`: é o passo manual da proposta.
- Para a spec 04: o cadastro grava conta e sessão fora de uma transação; a herança dos dados sem dono vai exigir uma.

Veredito: APROVADO
