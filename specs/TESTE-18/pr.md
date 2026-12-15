## Commit

feat(mural): recados no mural com posição e edição (TESTE-18)

Tabela Note e migração 20261215032833_mural; API em /api/notes, com restauração da exclusão em até 60 s.
Tela /mural: criar, editar, mudar a cor, excluir com Desfazer, arrastar e redimensionar no computador; grade de 2 colunas no celular.
Specs em specs/TESTE-18 (5 entregas); evidências por critério em cada evidencias.md.

## PR

Mural de recados (TESTE-18)

## O que muda
- Nova tela /mural com recados (papéis) que guardam posição, tamanho e camada no servidor.
- Criar, editar texto, mudar a cor e excluir; a exclusão tem Desfazer por 8 s, que restaura pelo mesmo id em até 60 s.
- Recado sem texto é válido: fica salvo no mural, só com a cor (rascunho fechado vazio faz POST com `""`; recado esvaziado faz PATCH com `""`), sem aviso.
- No computador, arrastar pelo texto e redimensionar pela alça do canto; no celular e no toque, grade de 2 colunas ordenada pelo menu ⋯.
- API nova (`/api/notes`), contratos em `packages/contracts/src/note.ts` e migração `20261215032833_mural`.

## Provas
48 critérios não visuais provados (104 linhas de teste) em `specs/TESTE-18/*/evidencias.md`, com o veredito de cada spec em APROVADO.
Não provado: a trava de concorrência (CA-10 da 01) falhou só numa execução, e o toque real em aparelho não foi medido (a rolagem por dedo foi conferida pela leitura do código).

## Conferir na tela
4 critérios visuais, ainda `conferir` (o card não pede aprovação visual):
- /mural, cinco cores nos dois temas: `specs/TESTE-18/prototipo/cap-escuro-b.png` e `cap-claro-b.png`.
- /mural, arrastar e alça de redimensionar, com movimento reduzido.
- /mural a 375 px, com e sem o ⋯ aberto.
- /mural, ⋯ > Excluir com o aviso no pé, nos dois temas.

## Antes de subir
- Rodar a migração `20261215032833_mural` antes de subir a API (`prisma migrate deploy`); ela já está aplicada no banco de desenvolvimento.
- Reiniciar o `pnpm dev`: o cliente Prisma foi regerado com o modelo `Note`.
- Subir a API antes do web: a tela `/mural` chama `/api/notes`.
- Nenhuma variável de ambiente nova.

## Decisões
- Posição e tamanho em rem, para não mudar com o zoom; a raiz tem `font-size` de 80%.
- Camada e ordem são do servidor: o cliente nunca manda `z` nem `position` no PATCH.
- Recado sem texto fica salvo (ajuste pedido pelo dono depois da revisão): a API aceita texto vazio ou só com espaços; mais de 280 caracteres, NUL ou não texto seguem 400 com "text é obrigatório e deve ter até 280 caracteres".
- Teste antigo da migração do Kanban (`migracoes.e2e-spec.ts`) só mudou o preparo: aplica as migrações posteriores antes do diff. A expectativa não mudou.
