# Evidências: situação da conta e modo leitura na API

Rodada de revisão: 1

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-1: %s dá %s" | provado |
| CA-1 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-1: só leitura não escreve" | provado |
| CA-2 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-2: no instante exato de gratisAte é leitura, e um milissegundo antes ainda é gratis" | provado |
| CA-2 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-2: no instante exato de assinaturaAte a cancelada é leitura, e um milissegundo antes ainda é cancelando" | provado |
| CA-3 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-3: %s é gratis enquanto gratisAte não passou e leitura depois" | provado |
| CA-4 | unitário | apps/api/src/assinatura/situacao.spec.ts › "CA-4: isento com o grátis vencido, %s, é ativa" | provado |
| CA-4 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-4: conta isenta escreve com o grátis vencido e sem assinatura, e vem como ativa" | provado |
| CA-5 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-5: cadastro, entrar e eu trazem a situação e ignoram isento e situacao mandados no corpo" | provado |
| CA-6 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-6: em leitura, toda rota de escrita registrada responde 402 e nada muda no banco" | provado |
| CA-7 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-7: em leitura, as leituras, o eu e o sair respondem normalmente" | provado |
| CA-8 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-8: conta %s escreve" | provado |
| CA-8 | integração | apps/api/test/modo-leitura.e2e-spec.ts › "CA-8: a cancelando passa a receber 402 quando assinaturaAte passa, sem nada mudar no banco" | provado |
| CA-9 | integração | apps/api/test/migracoes.e2e-spec.ts › "CA-9: aplicar a migração da assinatura mantém as contas e os dados, com os campos novos vazios, e o migrate diff é vazio" | provado |

- Guard: as 20 rotas de escrita registradas (fora de `auth`) estão no CA-6; nenhum caminho GET grava dados de tarefas, mural ou quadro (só a sessão é renovada ou apagada).
- Testes antigos: só mudaram as duas expectativas de `auth.e2e-spec.ts` e o preparo em `test/support/auth.ts`, como lista o `tarefas.md`.
- Sem teste, para a 03: cancelada com `assinaturaAte` nula fica `cancelando` sem prazo (`situacao.ts`); o webhook precisa gravar os dois juntos.
- A suíte não foi rodada nesta revisão (resultado do implementador).

Veredito: APROVADO
