# Evidências: Remover o Slot do Radix e a prop asChild do Button

Rodada de revisão: 2

| Critério | Tipo | Teste (arquivo › nome) | Situação |
|---|---|---|---|
| CA-1 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-1: o Button vira type="button" por padrão e mantém o type informado" | provado |
| CA-1 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-3: os botões de ação vêm do Button e mantêm nome acessível e aria-*" | provado |
| CA-1 | componente | apps/web/src/features/todos/componentes-ui.test.tsx › "CA-3: Limpar busca e Desfazer também vêm do Button" | provado |

Notas:
- Só o CA-1 é critério (decisão do desenvolvedor). O teste novo prova o `type` padrão e o `submit` mantido; os dois CA-3 antigos (variantes, aria, nomes) estão sem expectativa alterada: no arquivo só entrou o import do `Button` e o teste novo. Teste novo passa antes e depois (refatoração).
- Conferência no diff (não é critério), contra a Base 4e71cab:
  - grep de `react-slot` e `asChild` em apps/web/src, apps/web/package.json e .github: `react-slot` não aparece; `asChild` aparece só em `.github/skills/web-next/SKILL.md:26`, na frase negativa "sem `asChild`" (não é uso; aceito).
  - package.json perde só `@radix-ui/react-slot`. Lockfile: 34 remoções e 0 adições (importador do web, `react-slot@1.5.0` e `react-compose-refs@1.1.5`); nada adicionado nem atualizado. A `react-slot@1.2.3` que sobra é transitiva do Prisma Studio (apps/api).
  - `pnpm install --frozen-lockfile` rodado por mim: passou.
  - `button.tsx`: sempre `<button>`, `type ?? 'button'`, `data-slot` e `cva` intactos; o diff só tira `asChild`, o import e o ramo `Comp`.
  - Skill web-next: só a frase do Slot foi trocada, sem regra nova.
- Ninguém mediu a aparência: o card não mexe em estilo (mesmas classes e variantes), então não há `## Comparação com a base`.

Veredito: APROVADO
