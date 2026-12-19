import {
  CategorySource,
  ChartAccountNature,
  ImportSource,
  ReconciliationStatus,
  TransactionType,
} from '../enums';

export interface TransactionDTO {
  id: string;
  companyId: string;
  bankAccountId: string;
  importBatchId: string | null;
  date: string; // YYYY-MM-DD
  settlementDate: string | null;
  description: string;
  historico: string | null;
  document: string | null;
  amount: string; // decimal serialized as string
  type: TransactionType;
  balanceAfter: string | null;
  competenceYear: number;
  competenceMonth: number;
  origin: ImportSource;
  status: ReconciliationStatus;
  categoryId: string | null;
  categoryName: string | null;
  partyId: string | null;
  partyName: string | null;
  costCenterId: string | null;
  costCenterName: string | null;
  categorySource: CategorySource | null;
}

export interface TransactionListFilters {
  companyId: string;
  bankAccountId?: string;
  year?: number;
  month?: number;
  categoryId?: string;
  /** Só lançamentos sem categoria; tem precedência sobre categoryId. */
  uncategorized?: boolean;
  status?: ReconciliationStatus;
  partyId?: string;
  costCenterId?: string;
  /** Filtra pela natureza da conta do Plano de Contas vinculada à categoria. */
  natures?: ChartAccountNature[];
  /** Filtra por uma conta específica do Plano de Contas vinculada à categoria. */
  chartAccountId?: string;
  /** Filtra por entradas (CREDITO) ou saídas (DEBITO). */
  type?: TransactionType;
  /** Busca "OU" em descrição/histórico/documento. */
  search?: string;
  /** Filtro dedicado de descrição (contém) — independente de `historico`. */
  description?: string;
  /** Filtro dedicado de histórico (contém) — independente de `description`. */
  historico?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'date' | 'amount' | 'description' | 'historico' | 'status' | 'categoryName' | 'costCenterName';
  sortDir?: 'asc' | 'desc';
}

export interface TransactionListResponse {
  items: TransactionDTO[];
  total: number;
  page: number;
  pageSize: number;
}

export type BulkTransactionAction = 'CONCILIAR' | 'IGNORAR' | 'EXCLUIR' | 'CATEGORIZAR';

export interface BulkTransactionRequest {
  ids: string[];
  action: BulkTransactionAction;
  categoryId?: string;
  costCenterId?: string;
}
