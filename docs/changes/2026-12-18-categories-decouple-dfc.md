# fix(categories): categoria não depende mais de linha da DFC pra ser usável, e ganhou agrupadora explícita

- **Date:** 2026-12-18
- **Type:** fix
- **Scope:** categories, transactions, web

## What changed
Uma categoria-folha agora pode ser atribuída a um lançamento (manualmente,
em lote ou por regra) só por ser folha ativa e não-agrupadora da mesma
empresa — igual já funcionava com o Plano de Contas
(`assertAssignableChartAccount`). Antes, `assertAssignableCategory` também
exigia que a folha tivesse uma linha da DFC mapeada, senão a API rejeitava a
atribuição com 400. O campo `dfcLine` continua existindo no modelo (legado,
totalmente opcional) e a tela de Categorias ganhou uma seção "Avançado"
recolhida pra ele, com o Plano de Contas promovido a campo principal.

`Category` também ganhou o campo `isGroup` (migration
`20261218185225_add_category_is_group`): uma categoria pode ser declarada
agrupadora **já na criação**, via checkbox na tela, sem precisar esperar
ganhar a primeira subcategoria. Antes, "Despesas ADM" só virava agrupadora
de fato depois que a primeira subcategoria fosse criada dentro dela — até
lá, por ser tecnicamente uma folha sem filhos, o sistema a tratava como
atribuível a lançamentos, o que não fazia sentido pra uma categoria pensada
como organizacional desde o início. Criar/editar uma categoria com
`isGroup: true` zera `chartAccountId` e `dfcLine` automaticamente (mesma
limpeza que já acontecia na promoção automática via `demoteToGroup`).

O filtro de Classificação usado em Relatórios, Regras e na grade de
Lançamentos (`toCategoryOptions`) segue a mesma regra de seleção agora
(folha E não-agrupadora) — ajustado junto, então toda tela que usa esse
filtro reflete as duas mudanças automaticamente.

## Why
A árvore de Categorias deveria ser uma ferramenta de classificação livre
("crie 'Despesas ADM' e organize dentro dela o que fizer sentido"), mas
estava com cara de DFC — e a DFC está congelada, não recebe mais ajustes.
Exigir linha da DFC pra usar uma categoria normal não fazia mais sentido e
bloqueava um fluxo de trabalho válido. E criar a categoria-pai explicitamente
(em vez de só deduzir isso depois que ela ganha uma subcategoria) é como o
usuário realmente pensa o cadastro: primeiro decide que "Despesas ADM" é um
grupo, depois povoa com subcategorias.

## Notes
- Migration: `20261218185225_add_category_is_group`.
- `dfc.service.ts` já tolera categoria sem linha (cai em "Não classificado"),
  então nada muda no cálculo da DFC em si.
- `assertKindMatchesLine` continua validando a compatibilidade tipo↔linha
  *se* uma linha for informada — só a obrigatoriedade caiu.
- O checkbox "agrupadora" fica travado (disabled) na edição se a categoria já
  tiver subcategorias — nesse caso ela já é agrupadora de fato, não dá pra
  reverter por ali.
