import { ChartAccountNature } from '../enums';

export interface ChartAccountReportNode {
  id: string;
  code: string | null;
  name: string;
  nature: ChartAccountNature | null;
  children: ChartAccountReportNode[];
  monthly: number[]; // length 12, index 0 = Janeiro
  total: number;
}

export interface ChartAccountReport {
  companyId: string;
  year: number;
  natures: ChartAccountNature[] | null;
  costCenterId: string | null;
  bankAccountId: string | null;
  tree: ChartAccountReportNode[];
  totalByNature: Partial<Record<ChartAccountNature, number[]>>;
  /** Lançamentos categorizados mas sem conta do plano de contas vinculada. */
  unclassified: number[];
}
