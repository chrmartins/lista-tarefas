## Mapa
- Tocar: `apps/web/src/components/ui/button.tsx`, `apps/web/package.json`, `pnpm-lock.yaml`, `.github/skills/web-next/SKILL.md` (linha 26), `apps/web/src/features/todos/componentes-ui.test.tsx` (teste novo).
- Exemplo: `input.tsx`/`textarea.tsx` em `components/ui/` (componente sem `Slot`).
- Testes atuais: `componentes-ui.test.tsx` (CA-3, CA-6, CA-7), `menus.test.tsx`, `todos-ajustes.test.tsx`.
- Focados: `pnpm --filter @lista-tarefas/web test componentes-ui`; `grep -rn "react-slot\|asChild" apps/web/src apps/web/package.json .github`.
- Atenção: o lockfile pode manter `@radix-ui/react-slot@1.2.3` como transitiva; confira o que sobra com `pnpm why @radix-ui/react-slot`.

## 1. Remoção
- [x] 1.1 Teste do CA-1: em `componentes-ui.test.tsx`, `Button` sem `type` vira `type="button"` e com `type="submit"` mantém `submit` (passa antes e depois: é refatoração) — não se aplica "falhou sem a mudança"
- [x] 1.2 Em `button.tsx`, tirar `asChild`, o import do `Slot` e o ramo do `Comp`; manter `data-slot`, `type ?? 'button'` e as variantes.
- [x] 1.3 `pnpm remove @radix-ui/react-slot --filter @lista-tarefas/web` (atualiza package.json e lockfile).
- [x] 1.4 Atualizar a skill `web-next` (linha 26): tirar a frase sobre o `Slot`/`asChild`.
- [x] 1.5 Rodar `componentes-ui`, `menus` e `todos-ajustes` sem mudar nenhuma expectativa (verde na suíte inteira).
