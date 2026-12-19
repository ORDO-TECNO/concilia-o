'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatBRL, formatDateBR } from '@conciliacao/shared';
import type { TransactionDTO } from '@conciliacao/shared';

const STATUS_LABELS: Record<string, string> = {
  PENDENTE: 'Pendente',
  CONCILIADO: 'Conciliado',
  IGNORADO: 'Ignorado',
  DUPLICADO: 'Duplicado',
};

export type SortKey = 'date' | 'description' | 'historico' | 'amount' | 'categoryName' | 'costCenterName' | 'status';

const COLUMNS: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'date', label: 'Data' },
  { key: 'description', label: 'Descrição' },
  { key: 'historico', label: 'Histórico' },
  { key: 'amount', label: 'Valor', align: 'right' },
  { key: 'categoryName', label: 'Categoria' },
  { key: 'costCenterName', label: 'Centro de Custo' },
  { key: 'status', label: 'Status' },
];

/**
 * Lista plana e somente-leitura de lançamentos — usada pelos relatórios
 * fixos de Entradas/Saídas. Edição de lançamentos continua só em
 * Lançamentos; aqui é a base de dados do recorte, igual o CSV exportado.
 * Cabeçalhos clicáveis ordenam no servidor (mesmo sortBy/sortDir do export).
 */
export function ReportTransactionsTable({
  data,
  sortBy,
  sortDir,
  onSortChange,
}: {
  data: TransactionDTO[];
  sortBy: SortKey;
  sortDir: 'asc' | 'desc';
  onSortChange: (key: SortKey) => void;
}) {
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((col) => {
              const active = sortBy === col.key;
              const Icon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <TableHead key={col.key} className={col.align === 'right' ? 'text-right' : undefined}>
                  <button
                    type="button"
                    onClick={() => onSortChange(col.key)}
                    className={`inline-flex items-center gap-1 hover:text-foreground ${active ? 'text-foreground' : ''}`}
                  >
                    {col.label}
                    <Icon className="h-3 w-3" />
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUMNS.length} className="text-center text-sm text-muted-foreground">
                Nenhum lançamento neste recorte.
              </TableCell>
            </TableRow>
          )}
          {data.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="whitespace-nowrap">{formatDateBR(t.date)}</TableCell>
              <TableCell className="max-w-xs truncate">{t.description}</TableCell>
              <TableCell className="max-w-xs truncate text-muted-foreground">{t.historico ?? '-'}</TableCell>
              <TableCell
                className={`whitespace-nowrap text-right font-medium ${
                  Number(t.amount) >= 0 ? 'text-success' : 'text-destructive'
                }`}
              >
                {formatBRL(Number(t.amount))}
              </TableCell>
              <TableCell>{t.categoryName ?? '-'}</TableCell>
              <TableCell>{t.costCenterName ?? '-'}</TableCell>
              <TableCell>{STATUS_LABELS[t.status] ?? t.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
