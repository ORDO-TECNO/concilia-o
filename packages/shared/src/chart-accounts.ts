import { CategoryKind, ChartAccountNature } from './enums';

/**
 * Plano de Contas: hierarquia livre, definida pela própria empresa (ao
 * contrário da DFC, que é fixa — ver dfc-structure.ts). Só a conta-folha
 * carrega uma natureza; grupos/subtotais são derivados caminhando a árvore
 * de ChartAccount vinda do banco, não um literal como DFC_STRUCTURE.
 *
 * O que este arquivo fornece é só o mapa de compatibilidade entre o `kind`
 * da Categoria e a `nature` da conta do plano que ela pode referenciar —
 * mesma ideia de dfcLinesForKind/isDfcLineAllowedForKind, aplicada a um
 * segundo destino independente.
 */
const KIND_NATURES: Record<CategoryKind, ChartAccountNature[]> = {
  [CategoryKind.RECEITA]: [ChartAccountNature.RECEITA],
  [CategoryKind.DESPESA]: [ChartAccountNature.CUSTO, ChartAccountNature.DESPESA, ChartAccountNature.IMPOSTO],
  [CategoryKind.INVESTIMENTO]: [ChartAccountNature.INVESTIMENTO],
  [CategoryKind.FINANCIAMENTO]: [ChartAccountNature.FINANCIAMENTO],
};

export function naturesForKind(kind: CategoryKind): ChartAccountNature[] {
  return KIND_NATURES[kind] ?? [];
}

export function isNatureAllowedForKind(kind: CategoryKind, nature: ChartAccountNature): boolean {
  return naturesForKind(kind).includes(nature);
}

export const CHART_ACCOUNT_NATURE_LABELS: Record<ChartAccountNature, string> = {
  [ChartAccountNature.RECEITA]: 'Receita',
  [ChartAccountNature.CUSTO]: 'Custo',
  [ChartAccountNature.DESPESA]: 'Despesa',
  [ChartAccountNature.IMPOSTO]: 'Imposto',
  [ChartAccountNature.INVESTIMENTO]: 'Investimento',
  [ChartAccountNature.FINANCIAMENTO]: 'Financiamento',
};
