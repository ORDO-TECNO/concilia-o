# feat(web): ajuda contextual por tela

- **Date:** 2026-12-18
- **Type:** feat
- **Scope:** web

## What changed
Cada tela principal (Lançamentos, Categorias, Plano de Contas, Centro de
Custo, Fornecedores/Clientes, Contas bancárias, Regras, Relatórios,
Dashboard, Empresas e DFC) ganhou um ícone de ajuda (?) ao lado do título,
que abre um diálogo com um resumo direto de como aquela função funciona —
as regras de negócio principais, não um passo-a-passo genérico.

## Why
O tour de onboarding (`OnboardingTour`) é linear e só aparece uma vez (ou
quando reaberto pelo botão de ajuda geral) — ele ensina o fluxo completo do
sistema, não serve pra alguém que já usa a ferramenta mas esqueceu como uma
função específica funciona (ex: "como eu crio uma categoria-pai mesmo?").
A ajuda contextual cobre esse caso: sob demanda, específica da tela, sem
interromper ninguém que não precisa dela.

## Notes
- Novo componente `apps/web/components/ui/help-dialog.tsx` — reutiliza
  `Dialog`/`DialogContent` já existentes, controlado (sem `DialogTrigger`
  formal, só um botão com ícone que abre o diálogo).
- Conteúdo de cada tela é estático (JSX inline na própria página) — não é
  um sistema de CMS/i18n, é só texto direto refletindo as regras atuais.
