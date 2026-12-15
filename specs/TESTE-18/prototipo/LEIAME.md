# Protótipo aprovado: tela Mural

Aprovado pelo dono em 2026-12-14. Abra `mural.html` no navegador (nada é salvo; parâmetros: `?tema=claro`, `?variante=a`, `?editar=2`, `?menu=3`).

Decisões aprovadas:

- Terceiro item do menu lateral, "Mural", com título e "+ Novo recado" (fantasma) na mesma linha.
- Cores dos recados: variante B, post-it clássico suave, texto `#17151C` (12:1 ou mais), mesma cor nos dois temas. Exceção consciente à regra "só as seis cores da paleta", só para o papel dos recados.

  | Cor | Hex |
  |---|---|
  | Amarelo | `#EFE3AC` |
  | Rosa | `#F0CAD6` |
  | Menta | `#C5E4D4` |
  | Céu | `#C6D8EE` |
  | Pêssego | `#F3D0B8` |

- Desktop: arrastar livre (começa depois de 6 px), rotação ±2°, sombra suave, faixa de cola com o ⋯; clicar edita no próprio recado, com barra de cores (`aria-pressed` e ✓), Excluir e Pronto; recado vazio é descartado.
- Redimensionar no desktop puxando o canto inferior direito (10x8 a 28x24rem, sem passar da borda direita); alça focável "Redimensionar recado" com setas (1rem, Shift 4rem); no ⋯, "Tamanho": Pequeno 11x11, Médio 14x14, Grande 20x18. Recado maior pode cobrir os vizinhos; fica por cima o último mexido.
- Excluir sem confirmação: some e aparece "Recado excluído." com Desfazer por 8 s.
- Celular (até 767 px): grade de 2 colunas, recados quadrados, sem rotação, arrasto nem alça; ordem pelo ⋯ (Mover para o início, Subir, Descer).
- Texto que não cabe é cortado na borda (ajuste possível: esmaecido no fim).

Fora da primeira versão: mover por setas, transformar recado em tarefa ou cartão, mural maior que a tela, prazo, busca.

Capturas: `cap-*.png` (temas e variantes, celular) e `int-*.png` (editar, menu, arrastar, novo, redimensionar).
