# feat(shared): plano de contas, centro de custo e relatórios flexíveis

- **Date:** 2026-12-11
- **Type:** feat
- **Scope:** shared, categories, transactions, chart-accounts, cost-centers, reports, web

## What changed
Adicionados dois cadastros novos — Plano de Contas (árvore, igual Categorias)
e Centro de Custo (lista simples, igual Fornecedores/Clientes) — e uma seção
"Relatórios" (`/relatorios`) que agrega lançamentos pela árvore do Plano de
Contas, com filtro por natureza (Receita/Custo/Despesa/Imposto/Investimento/
Financiamento) e por centro de custo, e exporta tanto o resumo agregado
quanto os lançamentos crus do recorte. Cada `Category`-folha ganhou um link
opcional (`chartAccountId`) pra uma conta do plano — igual já acontecia com
`dfcLine` para a DFC — e cada `Transaction` ganhou `costCenterId`.

## Why
A DFC é um recorte fixo (3 grupos, 18 linhas hardcoded). Controladoria e
analistas precisavam de cortes livres — "só receita", "só imposto", "tudo
pelo plano de contas da empresa" — sem um indicador pronto único. A DFC não
foi alterada; os relatórios novos são aditivos e convivem com ela.

## Notes
- Migration `20261211005113_add_chart_accounts_cost_centers` (novos modelos
  `ChartAccount`/`CostCenter`, novo enum `ChartAccountNature`, novas colunas
  `categories.chart_account_id` e `transactions.cost_center_id`).
- `classification-rules` ainda não atribui `chartAccountId`/`costCenterId`
  automaticamente — só manual (inline/bulk), igual `partyId` hoje. Fica como
  próximo passo natural do motor de regras.
- Seed da empresa demo ganhou uma árvore de exemplo do Plano de Contas, 3
  centros de custo e o link de 4 categorias-folha já existentes.
