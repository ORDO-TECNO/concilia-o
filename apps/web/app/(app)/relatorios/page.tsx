'use client';

import * as React from 'react';
import { Landmark, Target, ArrowDownCircle, ArrowUpCircle, ChevronLeft } from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import { useChartAccountsFlat } from '@/lib/hooks/use-chart-accounts';
import { useCostCenters } from '@/lib/hooks/use-cost-centers';
import { useCategoryTree } from '@/lib/hooks/use-categories';
import { toCategoryOptions } from '@/lib/categories';
import { useTransactions, buildQuery, type TransactionFilters } from '@/lib/hooks/use-transactions';
import { ReportTransactionsTable, type SortKey } from '@/components/reports/report-transactions-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { HelpDialog } from '@/components/ui/help-dialog';
import { downloadFile } from '@/lib/api-client';
import { CHART_ACCOUNT_NATURE_LABELS, MONTH_LABELS, type TransactionType } from '@conciliacao/shared';

type ReportId = 'plano-de-contas' | 'centro-de-custo' | 'saidas' | 'entradas';

const ALL = '__all__';
const PAGE_SIZE = 50;

const REPORT_TYPES: { id: ReportId; label: string; description: string; icon: React.ElementType }[] = [
  { id: 'plano-de-contas', label: 'Plano de Contas', description: 'Cadastro completo da árvore contábil.', icon: Landmark },
  { id: 'centro-de-custo', label: 'Centro de Custo', description: 'Cadastro completo dos centros de custo.', icon: Target },
  {
    id: 'saidas',
    label: 'Saídas',
    description: 'Lançamentos de débito, filtráveis por classificação, plano de contas, centro de custo, descrição, histórico, ano e mês.',
    icon: ArrowDownCircle,
  },
  {
    id: 'entradas',
    label: 'Entradas',
    description: 'Lançamentos de crédito, filtráveis por classificação, plano de contas, centro de custo, descrição, histórico, ano e mês.',
    icon: ArrowUpCircle,
  },
];

export default function RelatoriosPage() {
  const { currentCompanyId } = useAuth();
  const [selected, setSelected] = React.useState<ReportId | null>(null);

  if (!currentCompanyId) {
    return <p className="text-sm text-muted-foreground">Selecione uma empresa no topo da página.</p>;
  }

  if (!selected) {
    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-1">
            <h1 className="text-xl font-semibold text-base-content">Relatórios</h1>
            <HelpDialog title="Como funciona Relatórios">
              <p>Quatro relatórios fixos — bases de dados simples e exportáveis, sem corte livre/pivot.</p>
              <ul>
                <li>
                  <b>Plano de Contas</b> e <b>Centro de Custo</b>: dump do cadastro em si (código, nome, status).
                </li>
                <li>
                  <b>Entradas</b> e <b>Saídas</b>: lançamentos de crédito/débito do período. Filtros são
                  independentes e combináveis: classificação, conta do Plano de Contas, centro de custo,
                  descrição, histórico, ano e mês.
                </li>
                <li>Clique no cabeçalho de qualquer coluna da tabela pra ordenar; clique de novo inverte a direção.</li>
                <li>Cada relatório exporta CSV/Excel com os mesmos filtros aplicados na tela.</li>
                <li>Pra indicador rápido (receita x despesa, saldo por mês), use o Dashboard.</li>
              </ul>
            </HelpDialog>
          </div>
          <p className="text-sm text-muted-foreground">
            Escolha um relatório fixo — a base de dados completa do recorte, pronta pra exportar.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {REPORT_TYPES.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelected(r.id)}
              className="flex flex-col items-start gap-2 rounded-xl border border-base-300 bg-base-100 p-4 text-left shadow-sm transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <r.icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-base-content">{r.label}</span>
              <span className="text-xs text-muted-foreground">{r.description}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const meta = REPORT_TYPES.find((r) => r.id === selected)!;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setSelected(null)} className="gap-1">
          <ChevronLeft className="h-4 w-4" />
          Relatórios
        </Button>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-base-content">{meta.label}</h1>
        <p className="text-sm text-muted-foreground">{meta.description}</p>
      </div>

      {selected === 'plano-de-contas' && <ChartAccountsRegistryReport companyId={currentCompanyId} />}
      {selected === 'centro-de-custo' && <CostCentersRegistryReport companyId={currentCompanyId} />}
      {selected === 'saidas' && <TransactionsDirectionReport companyId={currentCompanyId} type="DEBITO" fileLabel="saidas" />}
      {selected === 'entradas' && <TransactionsDirectionReport companyId={currentCompanyId} type="CREDITO" fileLabel="entradas" />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Plano de Contas (cadastro)
// ---------------------------------------------------------------------------

function ChartAccountsRegistryReport({ companyId }: { companyId: string }) {
  const { data: accounts, isLoading } = useChartAccountsFlat(companyId);
  const byId = React.useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a])), [accounts]);

  async function handleExport(format: 'csv' | 'xlsx') {
    await downloadFile(`/companies/${companyId}/chart-accounts/export?format=${format}`, `plano-de-contas-cadastro.${format}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
          Exportar CSV
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
          Exportar Excel
        </Button>
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Conta pai</TableHead>
              <TableHead>Natureza</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  Carregando...
                </TableCell>
              </TableRow>
            )}
            {accounts?.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="text-xs text-muted-foreground">{a.code ?? '-'}</TableCell>
                <TableCell className="font-medium">{a.name}</TableCell>
                <TableCell>{a.parentId ? (byId.get(a.parentId)?.name ?? '-') : '-'}</TableCell>
                <TableCell>
                  {a.nature ? <Badge variant="secondary">{CHART_ACCOUNT_NATURE_LABELS[a.nature]}</Badge> : '-'}
                </TableCell>
                <TableCell>
                  <Badge variant={a.isActive ? 'success' : 'secondary'}>{a.isActive ? 'Ativa' : 'Inativa'}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Centro de Custo (cadastro)
// ---------------------------------------------------------------------------

function CostCentersRegistryReport({ companyId }: { companyId: string }) {
  const { data: costCenters, isLoading } = useCostCenters(companyId);

  async function handleExport(format: 'csv' | 'xlsx') {
    await downloadFile(`/companies/${companyId}/cost-centers/export?format=${format}`, `centros-de-custo-cadastro.${format}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
          Exportar CSV
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
          Exportar Excel
        </Button>
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground">
                  Carregando...
                </TableCell>
              </TableRow>
            )}
            {costCenters?.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-xs text-muted-foreground">{c.code ?? '-'}</TableCell>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>
                  <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Ativo' : 'Inativo'}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Entradas / Saídas — lançamentos do período na direção escolhida, com
// filtros opcionais e independentes: plano de contas, centro de custo,
// histórico (texto), ano e mês.
// ---------------------------------------------------------------------------

function TransactionsDirectionReport({
  companyId,
  type,
  fileLabel,
}: {
  companyId: string;
  type: TransactionType;
  fileLabel: string;
}) {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => currentYear + 1 - i);

  const [year, setYear] = React.useState(currentYear);
  const [month, setMonth] = React.useState<number | undefined>(undefined);
  const [categoryId, setCategoryId] = React.useState<string | undefined>(undefined);
  const [chartAccountId, setChartAccountId] = React.useState<string | undefined>(undefined);
  const [costCenterId, setCostCenterId] = React.useState<string | undefined>(undefined);
  const [description, setDescription] = React.useState('');
  const [historico, setHistorico] = React.useState('');
  const [sortBy, setSortBy] = React.useState<SortKey>('date');
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(1);

  const { data: categoryTree } = useCategoryTree(companyId);
  const categoryOptions = React.useMemo(() => toCategoryOptions(categoryTree), [categoryTree]);
  const { data: chartAccounts } = useChartAccountsFlat(companyId);
  const { data: costCenters } = useCostCenters(companyId);

  const filters: TransactionFilters = {
    type,
    year,
    month,
    categoryId,
    chartAccountId,
    costCenterId,
    description: description || undefined,
    historico: historico || undefined,
    sortBy,
    sortDir,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isFetching } = useTransactions(companyId, filters);
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function resetPage() {
    setPage(1);
  }

  function handleSortChange(key: SortKey) {
    if (key === sortBy) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('asc');
    }
    resetPage();
  }

  async function handleExport(format: 'csv' | 'xlsx') {
    const { page: _page, pageSize: _pageSize, ...exportFilters } = filters;
    const query = buildQuery(exportFilters);
    await downloadFile(
      `/companies/${companyId}/transactions/export?format=${format}${query ? `&${query}` : ''}`,
      `${fileLabel}-${year}.${format}`,
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-base-300 bg-base-100 p-3">
        <div className="w-28 space-y-1">
          <label className="text-xs text-muted-foreground">Ano</label>
          <Select
            value={String(year)}
            onValueChange={(v) => {
              setYear(Number(v));
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-36 space-y-1">
          <label className="text-xs text-muted-foreground">Mês</label>
          <Select
            value={month ? String(month) : ALL}
            onValueChange={(v) => {
              setMonth(v === ALL ? undefined : Number(v));
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos</SelectItem>
              {MONTH_LABELS.map((label, i) => (
                <SelectItem key={label} value={String(i + 1)}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-56 space-y-1">
          <label className="text-xs text-muted-foreground">Classificação</label>
          <Select
            value={categoryId ?? ALL}
            onValueChange={(v) => {
              setCategoryId(v === ALL ? undefined : v);
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {categoryOptions.map((opt) => (
                <SelectItem key={opt.id} value={opt.id} disabled={!opt.selectable}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-56 space-y-1">
          <label className="text-xs text-muted-foreground">Plano de Contas</label>
          <Select
            value={chartAccountId ?? ALL}
            onValueChange={(v) => {
              setChartAccountId(v === ALL ? undefined : v);
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {chartAccounts?.filter((a) => a.nature).map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.code ? `${a.code} ${a.name}` : a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-56 space-y-1">
          <label className="text-xs text-muted-foreground">Centro de Custo</label>
          <Select
            value={costCenterId ?? ALL}
            onValueChange={(v) => {
              setCostCenterId(v === ALL ? undefined : v);
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos</SelectItem>
              {costCenters?.map((cc) => (
                <SelectItem key={cc.id} value={cc.id}>
                  {cc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-48 space-y-1">
          <label className="text-xs text-muted-foreground">Descrição</label>
          <Input
            placeholder="Buscar na descrição..."
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              resetPage();
            }}
          />
        </div>

        <div className="w-48 space-y-1">
          <label className="text-xs text-muted-foreground">Histórico</label>
          <Input
            placeholder="Buscar no histórico..."
            value={historico}
            onChange={(e) => {
              setHistorico(e.target.value);
              resetPage();
            }}
          />
        </div>

        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
            Exportar CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
            Exportar Excel
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="skeleton h-64 w-full rounded-xl bg-base-200" />
      ) : (
        <ReportTransactionsTable
          data={data?.items ?? []}
          sortBy={sortBy}
          sortDir={sortDir}
          onSortChange={handleSortChange}
        />
      )}

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total} lançamento(s) — página {page} de {totalPages}
          {isFetching && ' · atualizando...'}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Próxima
          </Button>
        </div>
      </div>
    </div>
  );
}
