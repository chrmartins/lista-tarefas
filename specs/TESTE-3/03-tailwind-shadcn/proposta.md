# Tailwind e shadcn/ui com ajuste de escala

Card: TESTE-3
Base: 867dac1136c914ce84f5c7c08e8f4b73840df539
Aprovação visual: sim

## Contexto

Após 01 e 02, trocar a infraestrutura visual da lista. Na pausa de aprovação, o desenvolvedor pediu a interface aproximadamente 80% do tamanho visual anterior. A referência foi capturada antes de qualquer alteração relevante, em 01; após esta entrega, comparar os mesmos estados e parar para aprovação do desenvolvedor.

## O que muda

- Integrar Tailwind e componentes shadcn/ui necessários, mapeando os tokens atuais dos dois temas e preservando layout, ilustrações, foco, mensagens, estados e animações.
- Reduzir aproximadamente a escala visual da interface para 80%, mantendo responsividade, acessibilidade e suporte ao zoom do navegador, sem alterar dados, comportamento, semântica ou controles.
- Preservar testes existentes, inclusive validação de 01, regressões de 02, jornada, acessibilidade e gatilhos de animação. Classes CSS podem ser reescritas nos testes com a mesma intenção e limites, sem enfraquecer expectativas; setup de provider só quando indispensável e explicado.
- Referências: `todos-panel.tsx`, `todos-estados-e-animacoes.test.tsx`, `acessibilidade.spec.ts` e `jornada-tarefas.spec.ts`. Consultar skills locais e documentação instalada do Next.

## Fora do escopo

Agenda, novas funcionalidades, mudança de domínio ou API, persistência, autenticação, permissões, paginação, seletor de tema, imagens externas e outras mudanças estéticas além da escala solicitada. Não instalar Playwright nem criar testes de comportamento novos; não incluir verificação completa como tarefa.

## Critérios de aceite

- **CA-1** Dada a lista, quando a pessoa cria pelo Enter e botão, conclui, filtra e reabre tarefas, então a ordem e os estados acessíveis da jornada são preservados.
- **CA-2** Dada a tela, quando usada por teclado, com título longo em viewport estreita ou com movimento reduzido, então os controles continuam operáveis, o conteúdo não transborda e os testes existentes de contraste e movimento reduzido mantêm seus limites.
- **CA-3** Dados carregamento, criação, confirmação de PATCH e filtragem, quando seus estados mudam, então skeleton, entrada apenas para tarefa criada, conclusão após confirmação e saída de itens filtrados mantêm seus gatilhos atuais.
- **CA-4** Dados os mesmos quatro estados, temas e dimensões capturados antes e depois, quando as imagens são comparadas, então a interface aparece aproximadamente 80% do tamanho visual anterior, mantendo cores, identidade tipográfica, disposição responsiva, ilustrações e controles, ressalvados os tamanhos preservados por acessibilidade (visual).

## Decisões tomadas sem consulta

- Pré-requisito: 01 e 02 concluídas e as 16 capturas em `specs/TESTE-3/01-zod-formulario-api/telas/antes/` disponíveis desde antes da primeira alteração relevante. Se faltarem, parar e recuperar a base isoladamente; não recriar o antes a partir da migração. Salvar as 16 imagens depois em `specs/TESTE-3/03-tailwind-shadcn/telas/depois/`, fora do git.
- Somente vazia, com tarefas pendentes e concluídas, carregando e erro de carga; cada estado em claro e escuro, 375×812 e 1280×800, com mesmas fixtures, relógio e movimento reduzido. Fotos não mostram transições: conferir hover e movimento ao vivo na jornada visual, sem criar outras capturas.
- `todos-estados-e-animacoes.test.tsx` prova skeleton e gatilhos, mas não mudanças rápidas de filtro nem limpeza de animações ativas ao alternar preferência; `acessibilidade.spec.ts` prova a preferência reduzida já ativa, não sua alteração durante animação. Preservar esses comportamentos originais e registrar a lacuna, sem adicionar testes fora das exceções aprovadas.
- Parar após capturas e verificação do fluxo, antes da revisão, para aprovação visual humana. Comparação visual não substitui testes de acessibilidade.
- Usar `WEB_PORT=43000 API_PORT=43001` no build e execução via Turbo após conferir portas; se ocupadas, escolher outras sem matar processos. Nunca executar Playwright de aceite isoladamente.
- Usar Button, Input e Card no padrão shadcn, adaptados aos tokens existentes; manter o checkbox nativo, cujos seletores e comportamento acessível já são exercitados. O Tailwind não aplica preflight para preservar o reset e a aparência originais; o alias do gerador shadcn também foi configurado no Vitest.
- Aplicar a escala por unidades relativas na raiz e ajustar os trechos dependentes do viewport, sem CSS zoom ou transformação global. Preservar o tamanho legível dos títulos das tarefas e do campo de entrada e uma área mínima para o checkbox; no celular, manter o empilhamento existente. A escala é aproximada, não uma equivalência pixel a pixel com o zoom do navegador.
