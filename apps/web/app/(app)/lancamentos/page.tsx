'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { RowSelectionState } from '@tanstack/react-table';
import { useAuth } from '@/lib/auth/auth-context';
import { useCategoryTree } from '@/lib/hooks/use-categories';
import { useCostCenters } from '@/lib/hooks/use-cost-centers';
import {
  buildQuery,
  useBulkTransactions,
  useTransactions,
  useUpdateTransaction,
  type TransactionFilters,
} from '@/lib/hooks/use-transactions';
import { TransactionsFilters } from '@/components/transactions/transactions-filters';
import { TransactionsTable } from '@/components/transactions/transactions-table';
import { BulkActionsBar } from '@/components/transactions/bulk-actions-bar';
import { Button } from '@/components/ui/button';
import { HelpDialog } from '@/components/ui/help-dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ImportPanel } from '@/components/imports/import-panel';
import { downloadFile } from '@/lib/api-client';
import { ReconciliationStatus } from '@conciliacao/shared';

const PAGE_SIZE = 50;

function parseStatus(value: string | null): ReconciliationStatus | undefined {
  return value && value in ReconciliationStatus ? (value as ReconciliationStatus) : undefined;
}

function parseFiltersFromSearchParams(params: URLSearchParams): TransactionFilters {
  return {
    bankAccountId: params.get('bankAccountId') ?? undefined,
    year: params.get('year') ? Number(params.get('year')) : undefined,
    month: params.get('month') ? Number(params.get('month')) : undefined,
    categoryId: params.get('categoryId') ?? undefined,
    uncategorized: params.get('uncategorized') === 'true' ? true : undefined,
    costCenterId: params.get('costCenterId') ?? undefined,
    status: parseStatus(params.get('status')),
    search: params.get('search') ?? undefined,
    page: params.get('page') ? Number(params.get('page')) : 1,
    pageSize: PAGE_SIZE,
  };
}

export default function LancamentosPage() {
  const { currentCompanyId } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});

  const filters = React.useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams]);

  const { data, isLoading, isFetching } = useTransactions(currentCompanyId, filters);
  const { data: categoryTree } = useCategoryTree(currentCompanyId);
  const { data: costCenters } = useCostCenters(currentCompanyId);
  const updateTransaction = useUpdateTransaction(currentCompanyId);
  const bulkTransactions = useBulkTransactions(currentCompanyId);

  const activeTab = searchParams.get('tab') === 'importar' ? 'importar' : 'lancamentos';

  function handleFilterChange(patch: Partial<TransactionFilters>) {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && key !== 'pageSize') params.set(key, String(value));
    });
    router.push(`/lancamentos?${params.toString()}`);
    setRowSelection({});
  }

  function handleTabChange(tab: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === 'importar') params.set('tab', 'importar');
    else params.delete('tab');
    router.push(`/lancamentos?${params.toString()}`);
  }

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);

  async function handleBulk(
    action: 'CONCILIAR' | 'IGNORAR' | 'EXCLUIR' | 'CATEGORIZAR',
    categoryId?: string,
    costCenterId?: string,
  ) {
    if (action === 'EXCLUIR' && !confirm(`Excluir ${selectedIds.length} lançamento(s)? Esta ação não pode ser desfeita.`)) {
      return;
    }
    await bulkTransactions.mutateAsync({ ids: selectedIds, action, categoryId, costCenterId });
    setRowSelection({});
  }

  async function handleExport(format: 'csv' | 'xlsx') {
    const { page: _page, pageSize: _pageSize, ...exportFilters } = filters;
    const query = buildQuery(exportFilters);
    await downloadFile(
      `/companies/${currentCompanyId}/transactions/export?format=${format}${query ? `&${query}` : ''}`,
      `lancamentos.${format}`,
    );
  }

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-semibold">Lançamentos</h1>
          <HelpDialog title="Como funciona Lançamentos">
            <p>
              <b>Aba Importar</b>
            </p>
            <ul>
              <li>Escolha a conta bancária ativa e envie um CSV ou OFX.</li>
              <li>
                O sistema normaliza CSV e OFX de qualquer banco pro mesmo layout interno antes de virar
                lançamento — o grid é sempre igual, não importa a origem.
              </li>
              <li>Duplicados (mesma conta, data, valor e descrição, ou mesmo FITID no OFX) são ignorados automaticamente.</li>
            </ul>
            <p>
              <b>Aba Lançamentos</b>
            </p>
            <ul>
              <li>Classifique por categoria e fornecedor/cliente — à mão, em lote (selecione linhas) ou por Regra.</li>
              <li>
                O Histórico é editável direto na grade (clique no campo, edite, saia do campo) — é um campo só,
                não tem um de observação separado.
              </li>
              <li>Marque o status: pendente, conciliado, ignorado ou duplicado (manual).</li>
              <li>O filtro "Sem categoria" é a fila do que falta classificar.</li>
            </ul>
          </HelpDialog>
        </div>
        {activeTab === 'lancamentos' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
              Exportar CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
              Exportar Excel
            </Button>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="lancamentos" data-tour="nav-lancamentos">
            Lançamentos
          </TabsTrigger>
          <TabsTrigger value="importar">Importar</TabsTrigger>
        </TabsList>

        <TabsContent value="lancamentos" className="space-y-4">
          <TransactionsFilters companyId={currentCompanyId} filters={filters} onChange={handleFilterChange} />

          <BulkActionsBar
            count={selectedIds.length}
            categories={categoryTree}
            costCenters={costCenters}
            loading={bulkTransactions.isPending}
            onConciliar={() => handleBulk('CONCILIAR')}
            onIgnorar={() => handleBulk('IGNORAR')}
            onExcluir={() => handleBulk('EXCLUIR')}
            onCategorizar={(categoryId, costCenterId) => handleBulk('CATEGORIZAR', categoryId, costCenterId)}
          />

          <div className="rounded-lg border bg-card">
            {isLoading ? (
              <p className="p-4 text-sm text-muted-foreground">Carregando...</p>
            ) : (
              <TransactionsTable
                data={data?.items ?? []}
                categories={categoryTree}
                costCenters={costCenters}
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                onCategoryChange={(id, categoryId) => updateTransaction.mutate({ id, input: { categoryId } })}
                onCostCenterChange={(id, costCenterId) => updateTransaction.mutate({ id, input: { costCenterId } })}
                onStatusChange={(id, status) => updateTransaction.mutate({ id, input: { status: parseStatus(status) } })}
                onHistoricoChange={(id, historico) => updateTransaction.mutate({ id, input: { historico } })}
              />
            )}
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {total} lançamento(s) — página {filters.page} de {totalPages}
              {isFetching && ' · atualizando...'}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => handleFilterChange({ page: filters.page - 1 })}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= totalPages}
                onClick={() => handleFilterChange({ page: filters.page + 1 })}
              >
                Próxima
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="importar">
          <ImportPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
