import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CategorySource, Prisma, ReconciliationStatus } from '@prisma/client';
import type { Response } from 'express';
import { Writable } from 'stream';
import { PrismaService } from '../../prisma/prisma.service';
import { assertUserBelongsToCompany } from '../../common/auth/company-membership';
import {
  assertAssignableCategory,
  assertCostCenterBelongsToCompany,
  assertPartyBelongsToCompany,
} from '../../common/domain/assignable';
import { ListTransactionsQueryDto } from './dto/list-transactions.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { BulkTransactionsDto } from './dto/bulk-transactions.dto';
import { ExportTransactionsQueryDto } from './dto/export-transactions.dto';
import { streamCsvExport, streamXlsxExport, type ExportRow } from '../../common/export/table-export';
import { formatDateBR } from '@conciliacao/shared';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(companyId: string, query: ListTransactionsQueryDto): Prisma.TransactionWhereInput {
    // natures e chartAccountId filtram pela mesma relação (category.chartAccount) — combinados
    // num único objeto pra um não sobrescrever o outro quando os dois vêm preenchidos.
    const categoryFilter: Prisma.CategoryWhereInput = {};
    if (query.natures?.length) categoryFilter.chartAccount = { nature: { in: query.natures } };
    if (query.chartAccountId) categoryFilter.chartAccountId = query.chartAccountId;

    return {
      companyId,
      ...(query.bankAccountId ? { bankAccountId: query.bankAccountId } : {}),
      ...(query.year ? { competenceYear: query.year } : {}),
      ...(query.month ? { competenceMonth: query.month } : {}),
      ...(query.uncategorized ? { categoryId: null } : query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.partyId ? { partyId: query.partyId } : {}),
      ...(query.costCenterId ? { costCenterId: query.costCenterId } : {}),
      ...(Object.keys(categoryFilter).length ? { category: categoryFilter } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { description: { contains: query.search, mode: 'insensitive' } },
              { historico: { contains: query.search, mode: 'insensitive' } },
              { document: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.description ? { description: { contains: query.description, mode: 'insensitive' } } : {}),
      ...(query.historico ? { historico: { contains: query.historico, mode: 'insensitive' } } : {}),
    };
  }

  /**
   * Monta o orderBy do Prisma. Colunas de relação (categoria/centro de custo)
   * ordenam pelo nome ligado, não pelo id — por isso não cabem no
   * `{ [sortBy]: sortDir }` direto usado pelas colunas escalares.
   */
  private buildOrderBy(
    sortBy: ListTransactionsQueryDto['sortBy'],
    sortDir: 'asc' | 'desc',
  ): Prisma.TransactionOrderByWithRelationInput[] {
    if (sortBy === 'categoryName') return [{ category: { name: sortDir } }, { id: 'asc' }];
    if (sortBy === 'costCenterName') return [{ costCenter: { name: sortDir } }, { id: 'asc' }];
    // Muitos lançamentos têm o mesmo valor na coluna escolhida; sem desempate a
    // ordem entre páginas não é determinística e linhas se repetem ou somem.
    return [{ [sortBy ?? 'date']: sortDir }, { id: 'asc' }];
  }

  async list(companyId: string, query: ListTransactionsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const where = this.buildWhere(companyId, query);

    const sortBy = query.sortBy ?? 'date';
    const sortDir = query.sortDir ?? 'desc';

    const [items, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: { category: true, party: true, costCenter: true },
        orderBy: this.buildOrderBy(sortBy, sortDir),
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      items: items.map((t) => this.toDto(t)),
      total,
      page,
      pageSize,
    };
  }

  /** Column headers — preserved exactly as before */
  static readonly EXPORT_HEADERS = [
    'Data',
    'Descrição',
    'Histórico',
    'Documento',
    'Valor',
    'Tipo',
    'Categoria',
    'Fornecedor/Cliente',
    'Centro de Custo',
    'Status',
    'Conta',
    'Competência',
  ] as const;

  private static readonly EXPORT_BATCH_SIZE = 1000;

  /** Maps a DB row to the export column order. */
  static toExportRow(
    t: Prisma.TransactionGetPayload<{
      include: { category: true; party: true; costCenter: true; bankAccount: true };
    }>,
  ): ExportRow {
    return [
      formatDateBR(t.date.toISOString().slice(0, 10)),
      t.description,
      t.historico ?? '',
      t.document ?? '',
      Number(t.amount),
      t.type,
      t.category?.name ?? '',
      t.party?.name ?? '',
      t.costCenter?.name ?? '',
      t.status,
      t.bankAccount.apelido ?? t.bankAccount.conta,
      `${String(t.competenceMonth).padStart(2, '0')}/${t.competenceYear}`,
    ];
  }

  /**
   * Async generator that fetches rows in cursor-paginated batches.
   *
   * Uses Prisma's native cursor + skip:1, which continues from the cursor
   * position within the established orderBy sequence. The id tiebreaker makes
   * the order deterministic so the cursor always points to an unambiguous row.
   *
   * NOTE: `id > cursor` in WHERE would only be correct if id were the sole
   * sort key. With any other primary sort (date, amount, description) it would
   * skip and/or duplicate rows across page boundaries.
   *
   * @param batchSize - Rows per fetch. Defaults to EXPORT_BATCH_SIZE (1 000).
   *                    Override in tests to force multiple page fetches with small datasets.
   */
  protected async *fetchExportBatches(
    where: Prisma.TransactionWhereInput,
    sortBy: ListTransactionsQueryDto['sortBy'],
    sortDir: 'asc' | 'desc',
    batchSize = TransactionsService.EXPORT_BATCH_SIZE,
  ): AsyncIterable<ExportRow[]> {
    let cursor: string | undefined;

    while (true) {
      const items = await this.prisma.transaction.findMany({
        where,
        include: { category: true, party: true, costCenter: true, bankAccount: true },
        // id tiebreaker makes the sort deterministic so the cursor is unambiguous.
        orderBy: this.buildOrderBy(sortBy, sortDir),
        take: batchSize,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });

      if (items.length === 0) break;

      yield items.map((t) => TransactionsService.toExportRow(t));

      if (items.length < batchSize) break;
      cursor = items[items.length - 1]!.id;
    }
  }

  /**
   * Streams the export directly into the Express Response.
   * Sets Content-Type and Content-Disposition, then writes rows in batches.
   */
  async streamExport(companyId: string, query: ExportTransactionsQueryDto, res: Response): Promise<void> {
    const where = this.buildWhere(companyId, query);
    const sortBy = query.sortBy ?? 'date';
    const sortDir = query.sortDir ?? 'desc';
    const format = query.format ?? 'csv';
    const filename = `lancamentos-${Date.now()}.${format}`;

    const batches = this.fetchExportBatches(where, sortBy, sortDir);

    if (format === 'xlsx') {
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      // Express Response extends http.ServerResponse which extends Writable
      await streamXlsxExport(res as unknown as Writable, [...TransactionsService.EXPORT_HEADERS], 'Lançamentos', batches);
    } else {
      res.set({
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      await streamCsvExport(res as unknown as Writable, [...TransactionsService.EXPORT_HEADERS], batches);
    }

    res.end();
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    const transaction = await this.prisma.transaction.findUnique({ where: { id } });
    if (!transaction) throw new NotFoundException('Lançamento não encontrado');
    await assertUserBelongsToCompany(this.prisma, userId, transaction.companyId);
    if (dto.categoryId) {
      await assertAssignableCategory(this.prisma, transaction.companyId, dto.categoryId);
    }
    if (dto.partyId) {
      await assertPartyBelongsToCompany(this.prisma, transaction.companyId, dto.partyId);
    }
    if (dto.costCenterId) {
      await assertCostCenterBelongsToCompany(this.prisma, transaction.companyId, dto.costCenterId);
    }

    const updated = await this.prisma.transaction.update({
      where: { id },
      data: {
        ...(dto.categoryId === null
          ? { categoryId: null, categorySource: null, appliedRuleId: null }
          : dto.categoryId !== undefined
            ? { categoryId: dto.categoryId, categorySource: CategorySource.MANUAL, appliedRuleId: null }
            : {}),
        ...(dto.partyId !== undefined ? { partyId: dto.partyId } : {}),
        ...(dto.costCenterId !== undefined ? { costCenterId: dto.costCenterId } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.historico !== undefined ? { historico: dto.historico } : {}),
      },
      include: { category: true, party: true, costCenter: true },
    });

    return this.toDto(updated);
  }

  async bulk(userId: string, companyId: string, dto: BulkTransactionsDto) {
    const transactions = await this.prisma.transaction.findMany({
      where: { id: { in: dto.ids } },
      select: { id: true, companyId: true },
    });

    if (transactions.length !== dto.ids.length) {
      throw new BadRequestException('Alguns lançamentos não foram encontrados');
    }
    if (transactions.some((t) => t.companyId !== companyId)) {
      throw new BadRequestException('Lançamentos pertencem a outra empresa');
    }
    await assertUserBelongsToCompany(this.prisma, userId, companyId);

    switch (dto.action) {
      case 'CONCILIAR':
        await this.prisma.transaction.updateMany({
          where: { id: { in: dto.ids } },
          data: { status: ReconciliationStatus.CONCILIADO },
        });
        break;
      case 'IGNORAR':
        await this.prisma.transaction.updateMany({
          where: { id: { in: dto.ids } },
          data: { status: ReconciliationStatus.IGNORADO },
        });
        break;
      case 'EXCLUIR':
        await this.prisma.transaction.deleteMany({ where: { id: { in: dto.ids } } });
        break;
      case 'CATEGORIZAR':
        if (!dto.categoryId) {
          throw new BadRequestException('categoryId é obrigatório para a ação CATEGORIZAR');
        }
        await assertAssignableCategory(this.prisma, companyId, dto.categoryId);
        if (dto.costCenterId) {
          await assertCostCenterBelongsToCompany(this.prisma, companyId, dto.costCenterId);
        }
        await this.prisma.transaction.updateMany({
          where: { id: { in: dto.ids } },
          data: {
            categoryId: dto.categoryId,
            categorySource: CategorySource.MANUAL,
            appliedRuleId: null,
            ...(dto.costCenterId ? { costCenterId: dto.costCenterId } : {}),
          },
        });
        break;
    }

    return { success: true, affected: dto.ids.length };
  }

  private toDto(t: Prisma.TransactionGetPayload<{ include: { category: true; party: true; costCenter: true } }>) {
    return {
      id: t.id,
      companyId: t.companyId,
      bankAccountId: t.bankAccountId,
      importBatchId: t.importBatchId,
      date: t.date.toISOString().slice(0, 10),
      settlementDate: t.settlementDate ? t.settlementDate.toISOString().slice(0, 10) : null,
      description: t.description,
      historico: t.historico,
      document: t.document,
      amount: t.amount.toString(),
      type: t.type,
      balanceAfter: t.balanceAfter ? t.balanceAfter.toString() : null,
      competenceYear: t.competenceYear,
      competenceMonth: t.competenceMonth,
      origin: t.origin,
      status: t.status,
      categoryId: t.categoryId,
      categoryName: t.category?.name ?? null,
      partyId: t.partyId,
      partyName: t.party?.name ?? null,
      costCenterId: t.costCenterId,
      costCenterName: t.costCenter?.name ?? null,
      categorySource: t.categorySource,
    };
  }
}
