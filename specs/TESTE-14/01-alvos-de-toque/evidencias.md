# Evidências: Alvos de toque seguem o DESIGN.md

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-1: no Dia, Detalhes mede ao menos 32 x 32" | provado |
| CA-2 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-2: na Semana, Detalhes mede ao menos 32 x 32, com e sem descrição" | provado |
| CA-3 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-3: Editar, Salvar e Cancelar medem ao menos 36 px de altura" | provado |
| CA-4 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-4: Excluir e Cancelar da confirmação medem ao menos 36 px, pela linha e pelo painel" | provado |
| CA-5 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-5 e CA-6: sem rolagem horizontal, Detalhes e lixeira na linha do título, Salvar e Cancelar cabem" | provado |
| CA-6 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-5 e CA-6: sem rolagem horizontal, Detalhes e lixeira na linha do título, Salvar e Cancelar cabem" | provado |
| CA-7 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-7: no mouse a 1280 px, os botões medem ao menos 24 px de altura e de largura" | provado |
| CA-9 | e2e | apps/e2e/tests/alvos-de-toque.spec.ts › "CA-9: o aviso Descartar alterações? mede ao menos 36 px de altura em Descartar e Continuar editando" | provado |
| CA-8 | visual | localhost: "## Comparação com a base" em specs/TESTE-14/01-alvos-de-toque/tarefas.md (mouse 1280 sem diferenças) | conferir |

Notas:
- CA-3, CA-4 e CA-9 usam `expect.soft` direto na caixa de cada botão (o teste falha se qualquer uma falhar). Com a regra de toque zerada (mutação relatada pelo orquestrador, CSS restaurado: o diff atual tem só o esperado), todas falharam, cada medida por si, mas ninguém viu Salvar, Cancelar e Excluir falharem uma a uma por regra separada.
- CA-5 a CA-7 passam na base; a prova de falha foi mutação do CSS relatada pelo orquestrador (não reproduzida aqui). CA-5 não prova "título não cortado além da base": só a comparação com a base.
- CA-9 foi medido só no toque a 375 px, no Dia.

Veredito: APROVADO
