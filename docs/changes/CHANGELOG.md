# Changelog

Índice de mudanças médias-ou-maiores, mais recente primeiro. Cada linha aponta
para um doc curto em `docs/changes/`. Convenção completa em
[`docs/dev-phases.md`](../dev-phases.md) e no template abaixo.

> Formato: `- YYYY-MM-DD — type(module): resumo de uma linha → [doc](arquivo.md)`

## Entradas

- 2026-12-18 — feat(web): ajuda contextual por tela → [doc](2026-12-18-contextual-help.md)
- 2026-12-18 — fix(categories): categoria não depende mais de linha da DFC pra ser usável → [doc](2026-12-18-categories-decouple-dfc.md)
- 2026-12-18 — feat(web): relatórios fixos, plano de contas completo e CRUD completo nos cadastros → [doc](2026-12-18-reports-chart-accounts-crud.md)
- 2026-12-11 — feat(shared): plano de contas, centro de custo e relatórios flexíveis → [doc](2026-12-11-reports-chart-accounts-cost-centers.md)
- 2026-10-16 — feat(app): manual and Swagger served by the API, build entrypoint fix → [doc](2026-10-16-app-docs-served.md)
- 2026-10-16 — chore(app): interactive project manual → [doc](2026-10-16-app-manual.md)
- 2026-10-16 — fix(imports): dedupe of identical rows, balance lines, parser and counter fixes → [doc](2026-10-16-imports-correctness.md)
- 2026-10-16 — fix(transactions): block cross-company and group-category assignments → [doc](2026-10-16-app-tenant-integrity.md)
- 2026-10-16 — fix(categories): enforce category tree rules → [doc](2026-10-16-categories-tree-rules.md)
- 2026-10-16 — fix(dfc): exclude ignored/duplicate, unclassified row, cents rounding → [doc](2026-10-16-dfc-consistency.md)
- 2026-10-16 — fix(classification-rules): per-field rule resolution and target validation → [doc](2026-10-16-classification-rules-engine.md)
- 2026-10-16 — feat(web): global error toast, cache invalidation and registry actions → [doc](2026-10-16-web-feedback-and-cache.md)
- 2026-10-16 — chore(app): run e2e and web tests in CI → [doc](2026-10-16-app-ci-e2e.md)
- 2026-09-26 — chore(web): rebrand de Ordo para Ledger → [doc](2026-09-26-web-rebrand-ledger.md)
- 2026-08-24 — fix(imports): wrap data writes in $transaction for all-or-nothing import (NFR-2 atomicity) → [doc](2026-08-24-imports-atomic.md)
- 2026-08-24 — chore(web): landing alinhada ao design system (Button + tokens de cor) → [doc](2026-08-24-web-landing-design-system.md)
- 2026-08-23 — feat(transactions): streaming export for CSV and XLSX (NFR-1) → [doc](2026-08-23-transactions-export-streaming.md)
- 2026-08-23 — chore(app): documenta requisitos não-funcionais e plano de escala → [doc](2026-08-23-app-nfr-doc.md)
- 2026-08-23 — feat(web): tour de onboarding com navegação entre páginas → [doc](2026-08-23-web-tour-navigation.md)
- 2026-08-23 — feat(web): logo Ledger no design system e na aplicação → [doc](2026-08-23-web-logo-ordo.md)
- 2026-08-23 — fix(app): gera Prisma Client no CI (destrava os dois pipelines) → [doc](2026-08-23-app-ci-prisma-generate.md)
- 2026-08-23 — feat(auth): avatar do Google exibido no usuário/topbar → [doc](2026-08-23-auth-avatar-google.md)
- 2026-08-23 — chore(app): design cleanup — ConfigService, typed api-client, error logging, deploy runbook → [doc](2026-08-23-app-design-cleanup.md)
- 2026-08-23 — chore(app): testing coverage — auth unit, guards, e2e, web tests → [doc](2026-08-23-app-testing-coverage.md)
- 2026-08-23 — feat(auth): login com Google (OAuth) com vínculo de conta → [doc](2026-08-23-auth-oauth-google.md)
- 2026-08-23 — feat(auth): rate limiting em rotas de autenticação → [doc](2026-08-23-auth-rate-limiting.md)
- 2026-08-23 — chore(app): configura ESLint em todos os workspaces → [doc](2026-08-23-app-eslint-config.md)
- 2026-08-22 — chore(app): CI skeleton com lint, typecheck e testes → [doc](2026-08-22-app-ci-skeleton.md)
- 2026-08-22 — chore(app): deploy blockers — env validation, cookie, health check → [doc](2026-08-22-app-deploy-blockers.md)

<!-- Adicione novas entradas aqui, no topo. -->
