import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../../prisma/prisma.service';

type Db = Pick<PrismaService, 'category' | 'party' | 'chartAccount' | 'costCenter'>;

/**
 * Uma categoria só pode ser atribuída a um lançamento (manualmente ou por
 * regra) se for da mesma empresa, estiver ativa e não for agrupadora — nem
 * por já ter subcategorias, nem por ter sido declarada `isGroup` na criação
 * (uma agrupadora vazia também não recebe lançamento). Não depende mais de
 * linha da DFC: a DFC está congelada, categoria sem linha só cai em "Não
 * classificado" lá, sem impedir o uso normal da categoria no resto do sistema.
 */
export async function assertAssignableCategory(db: Db, companyId: string, categoryId: string): Promise<void> {
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { companyId: true, isActive: true, isGroup: true, name: true, _count: { select: { children: true } } },
  });
  if (!category || category.companyId !== companyId) {
    throw new BadRequestException('Categoria inválida para esta empresa');
  }
  if (!category.isActive) {
    throw new BadRequestException(`A categoria "${category.name}" está inativa`);
  }
  if (category.isGroup || category._count.children > 0) {
    throw new BadRequestException(`"${category.name}" é uma categoria agrupadora — escolha uma subcategoria`);
  }
}

/** Fornecedor/cliente precisa ser da mesma empresa do lançamento/regra. */
export async function assertPartyBelongsToCompany(db: Db, companyId: string, partyId: string): Promise<void> {
  const party = await db.party.findUnique({ where: { id: partyId }, select: { companyId: true } });
  if (!party || party.companyId !== companyId) {
    throw new BadRequestException('Fornecedor/cliente inválido para esta empresa');
  }
}

/**
 * Uma categoria só pode referenciar uma conta do Plano de Contas se a conta
 * for da mesma empresa, estiver ativa e for uma folha com natureza definida
 * — mesma regra de assertAssignableCategory, aplicada ao segundo destino.
 */
export async function assertAssignableChartAccount(
  db: Db,
  companyId: string,
  chartAccountId: string,
): Promise<void> {
  const account = await db.chartAccount.findUnique({
    where: { id: chartAccountId },
    select: { companyId: true, isActive: true, nature: true, name: true, _count: { select: { children: true } } },
  });
  if (!account || account.companyId !== companyId) {
    throw new BadRequestException('Conta do plano de contas inválida para esta empresa');
  }
  if (!account.isActive) {
    throw new BadRequestException(`A conta "${account.name}" está inativa`);
  }
  if (account._count.children > 0 || !account.nature) {
    throw new BadRequestException(
      `"${account.name}" é uma conta agrupadora — escolha uma subconta com natureza definida`,
    );
  }
}

/** Centro de custo precisa ser da mesma empresa do lançamento. */
export async function assertCostCenterBelongsToCompany(
  db: Db,
  companyId: string,
  costCenterId: string,
): Promise<void> {
  const costCenter = await db.costCenter.findUnique({ where: { id: costCenterId }, select: { companyId: true } });
  if (!costCenter || costCenter.companyId !== companyId) {
    throw new BadRequestException('Centro de custo inválido para esta empresa');
  }
}
