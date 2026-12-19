import { Injectable } from '@nestjs/common';
import { ChartAccount, ChartAccountNature, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CASHFLOW_EXCLUDED_STATUSES,
  CHART_ACCOUNT_NATURE_LABELS,
  MONTH_LABELS,
  type ChartAccountReport,
  type ChartAccountReportNode,
} from '@conciliacao/shared';
import { buildCsvBuffer, buildXlsxBuffer } from '../../common/export/table-export';

function emptyMonths(): number[] {
  return Array(12).fill(0);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sumArrays(arrays: number[][]): number[] {
  const result = emptyMonths();
  for (const arr of arrays) {
    for (let i = 0; i < 12; i++) result[i] = round2(result[i] + arr[i]);
  }
  return result;
}

function total(arr: number[]): number {
  return arr.reduce((a, b) => round2(a + b), 0);
}

interface ChartAccountTreeNode extends ChartAccount {
  children: ChartAccountTreeNode[];
}

export interface ChartAccountsReportOptions {
  year: number;
  natures?: ChartAccountNature[];
  costCenterId?: string;
  bankAccountId?: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getChartAccountsReport(companyId: string, opts: ChartAccountsReportOptions): Promise<ChartAccountReport> {
    const where: Prisma.TransactionWhereInput = {
      companyId,
      competenceYear: opts.year,
      status: { notIn: [...CASHFLOW_EXCLUDED_STATUSES] },
      ...(opts.costCenterId ? { costCenterId: opts.costCenterId } : {}),
      ...(opts.bankAccountId ? { bankAccountId: opts.bankAccountId } : {}),
    };

    const grouped = await this.prisma.transaction.groupBy({
      by: ['categoryId', 'competenceMonth'],
      where,
      _sum: { amount: true },
    });

    const categoryIds = [...new Set(grouped.map((g) => g.categoryId).filter(Boolean))] as string[];
    const categories = await this.prisma.category.findMany({ where: { id: { in: categoryIds } } });
    const categoryChartAccount = new Map(categories.map((c) => [c.id, c.chartAccountId]));

    const accountTotals = new Map<string, number[]>();
    // Lançamento categorizado mas sem conta do plano vinculada não entra na
    // árvore — mas fica à parte pro usuário saber o que falta linkar (mesmo
    // raciocínio do "Não classificado" da DFC).
    const unclassified = emptyMonths();
    for (const g of grouped) {
      const chartAccountId = g.categoryId ? categoryChartAccount.get(g.categoryId) : null;
      if (!chartAccountId) {
        unclassified[g.competenceMonth - 1] = round2(unclassified[g.competenceMonth - 1] + Number(g._sum.amount ?? 0));
        continue;
      }
      if (!accountTotals.has(chartAccountId)) accountTotals.set(chartAccountId, emptyMonths());
      const monthly = accountTotals.get(chartAccountId)!;
      monthly[g.competenceMonth - 1] = round2(monthly[g.competenceMonth - 1] + Number(g._sum.amount ?? 0));
    }

    // Sem filtro de isActive: uma conta desativada depois de já ter
    // categorias linkadas não pode fazer o valor dela sumir do relatório
    // (mesma lógica de DfcService, que também não filtra por isActive aqui).
    const accounts = await this.prisma.chartAccount.findMany({ where: { companyId } });
    const byId = new Map<string, ChartAccountTreeNode>();
    accounts.forEach((a) => byId.set(a.id, { ...a, children: [] }));
    const roots: ChartAccountTreeNode[] = [];
    byId.forEach((node) => {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    const natureFilter = opts.natures?.length ? new Set(opts.natures) : null;

    const buildNode = (node: ChartAccountTreeNode): ChartAccountReportNode | null => {
      if (node.children.length === 0) {
        if (natureFilter && (!node.nature || !natureFilter.has(node.nature))) return null;
        const monthly = accountTotals.get(node.id) ?? emptyMonths();
        return { id: node.id, code: node.code, name: node.name, nature: node.nature, children: [], monthly, total: total(monthly) };
      }
      const children = node.children
        .map((c) => buildNode(c))
        .filter((n): n is ChartAccountReportNode => n !== null);
      if (natureFilter && children.length === 0) return null;
      const monthly = sumArrays(children.map((c) => c.monthly));
      return { id: node.id, code: node.code, name: node.name, nature: node.nature, children, monthly, total: total(monthly) };
    };

    const tree = roots.map((r) => buildNode(r)).filter((n): n is ChartAccountReportNode => n !== null);

    const totalByNature: Partial<Record<ChartAccountNature, number[]>> = {};
    const walkLeaves = (nodes: ChartAccountReportNode[]) => {
      for (const n of nodes) {
        if (n.children.length === 0) {
          if (!n.nature) continue;
          totalByNature[n.nature] = sumArrays([totalByNature[n.nature] ?? emptyMonths(), n.monthly]);
        } else {
          walkLeaves(n.children);
        }
      }
    };
    walkLeaves(tree);

    return {
      companyId,
      year: opts.year,
      natures: opts.natures ?? null,
      costCenterId: opts.costCenterId ?? null,
      bankAccountId: opts.bankAccountId ?? null,
      tree,
      totalByNature,
      unclassified,
    };
  }

  async exportChartAccountsReport(
    companyId: string,
    opts: ChartAccountsReportOptions,
    format: 'csv' | 'xlsx',
  ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
    const report = await this.getChartAccountsReport(companyId, opts);
    const headers = ['Conta', ...MONTH_LABELS.map((m) => m.slice(0, 3)), 'Total'];
    const rows: (string | number)[][] = [];

    const pushNode = (node: ChartAccountReportNode, depth: number) => {
      const indent = '  '.repeat(depth);
      const label = node.code ? `${indent}${node.code} ${node.name}` : `${indent}${node.name}`;
      rows.push([label, ...node.monthly, node.total]);
      node.children.forEach((child) => pushNode(child, depth + 1));
    };
    report.tree.forEach((node) => pushNode(node, 0));

    for (const [nature, monthly] of Object.entries(report.totalByNature) as [ChartAccountNature, number[]][]) {
      rows.push([`Total ${CHART_ACCOUNT_NATURE_LABELS[nature]}`, ...monthly, total(monthly)]);
    }
    rows.push(['Não classificado (sem conta do plano)', ...report.unclassified, total(report.unclassified)]);

    if (format === 'xlsx') {
      const buffer = await buildXlsxBuffer(headers, rows, `Plano de Contas ${opts.year}`);
      return {
        buffer,
        filename: `plano-de-contas-${opts.year}.xlsx`,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    const buffer = await buildCsvBuffer(headers, rows);
    return { buffer, filename: `plano-de-contas-${opts.year}.csv`, contentType: 'text/csv; charset=utf-8' };
  }
}
