# Remover o Slot do Radix e a prop asChild do Button

Card: TESTE-14
Base: 4e71cab9b5c185d5fe5af6f80b435515fce4b6a4
Tipo: refatoração

## Contexto

`apps/web/src/components/ui/button.tsx` importa `Slot` de `@radix-ui/react-slot` só para a prop `asChild`, que nenhum componente usa (confirmado: o único `asChild` em `apps/web/src` é o próprio `button.tsx`). A dependência está em `apps/web/package.json` (`^1.5.0`) e no `pnpm-lock.yaml`. A skill `.github/skills/web-next/SKILL.md` (linha 26) cita o `Slot`.

## O que muda

- `button.tsx`: sai a prop `asChild`, o import do `Slot` e o ramo `asChild ? Slot : 'button'`; o botão é sempre `<button>`, com `type="button"` por padrão.
- Dependência `@radix-ui/react-slot` removida de `apps/web/package.json` e do importador do web no `pnpm-lock.yaml` (`pnpm remove @radix-ui/react-slot --filter @lista-tarefas/web`).
- Skill `web-next` atualizada, sem a frase do `Slot`/`asChild`.

## Fora do escopo

- Outras dependências e outros componentes; aparência do botão (idêntica); nenhuma dependência é adicionada.
- Se `@radix-ui/react-slot` ainda aparecer no lockfile como dependência transitiva de outro pacote, isso não é removido à mão.

## Critérios de aceite

- **CA-1** Dado o `Button`, quando renderizado sem `type`, então vira `<button type="button">`; com `type="submit"` mantém `submit`; variantes, `size` e `className` continuam aplicados. Prova: testes existentes de `componentes-ui.test.tsx` (`CA-3: os botões de ação vêm do Button…`, `CA-3: Limpar busca e Desfazer também vêm do Button`) sem mudar expectativa, mais um teste novo do `type` padrão.

## Conferência no diff (não é critério)

A remoção da dependência não é comportamento, e build e tipos são a verificação final de toda spec. A conferência é do revisor, pelo diff, sem teste de guarda permanente:

- `grep` sem `react-slot` e `asChild` em `apps/web/src`, `apps/web/package.json` e `.github`;
- o lockfile muda só no importador do web e nas transitivas que só ele usava;
- `pnpm install --frozen-lockfile` passa.

## Decisões do desenvolvedor

- Remover a prop, o import e a dependência (package.json e lockfile) e atualizar a skill `web-next` (card).
- Fica só o CA-1: a remoção da dependência e build/tipos não são critérios; a ausência de `react-slot`/`asChild` é conferida pelo revisor no diff, sem teste permanente.

## Decisões tomadas sem consulta

- Sem teste permanente que leia `package.json`/lockfile (quebraria um card futuro que use `Slot`). O teste novo do `type` padrão guarda o único comportamento que importa.
- O lockfile é regenerado por `pnpm remove`, sem edição manual; a entrada transitiva `@radix-ui/react-slot@1.2.3` (de outro pacote Radix) pode permanecer, e só a de `apps/web` (1.5.0) sai.
