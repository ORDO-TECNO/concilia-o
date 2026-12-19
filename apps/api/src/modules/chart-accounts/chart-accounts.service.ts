import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ChartAccount } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { assertUserBelongsToCompany } from '../../common/auth/company-membership';
import { ChartAccountDto, UpdateChartAccountDto } from './dto/chart-account.dto';
import { CHART_ACCOUNT_NATURE_LABELS } from '@conciliacao/shared';
import { buildCsvBuffer, buildXlsxBuffer } from '../../common/export/table-export';

interface ChartAccountNode extends ChartAccount {
  children: ChartAccountNode[];
}

@Injectable()
export class ChartAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(companyId: string, flat: boolean) {
    const accounts = await this.prisma.chartAccount.findMany({
      where: { companyId, isActive: true },
      orderBy: { name: 'asc' },
    });

    if (flat) return accounts;

    const byId = new Map<string, ChartAccountNode>();
    accounts.forEach((c) => byId.set(c.id, { ...c, children: [] }));
    const roots: ChartAccountNode[] = [];
    byId.forEach((node) => {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  /**
   * Só folhas recebem o link de uma categoria e só folhas têm natureza. Uma
   * folha que ganha a primeira subconta vira agrupadora: não pode já ter
   * categorias apontando pra ela, e perde a natureza.
   */
  private async assertValidParent(companyId: string, parentId: string) {
    const parent = await this.prisma.chartAccount.findUnique({ where: { id: parentId } });
    if (!parent || parent.companyId !== companyId) {
      throw new BadRequestException('Conta pai inválida');
    }
    const categoryCount = await this.prisma.category.count({ where: { chartAccountId: parentId } });
    if (categoryCount > 0) {
      throw new BadRequestException(
        `"${parent.name}" já tem categorias vinculadas — reclassifique-as antes de criar subcontas nela`,
      );
    }
    return parent;
  }

  private async demoteToGroup(parentId: string) {
    await this.prisma.chartAccount.update({ where: { id: parentId }, data: { nature: null } });
  }

  /**
   * Mover uma conta para debaixo de uma das suas descendentes criaria um
   * ciclo — e contas em ciclo somem da árvore (nenhuma vira raiz). Sobe a
   * partir do novo pai até a raiz procurando a própria conta.
   */
  private async assertNotDescendant(accountId: string, newParentId: string) {
    let current: string | null = newParentId;
    const visited = new Set<string>();
    while (current && !visited.has(current)) {
      if (current === accountId) {
        throw new BadRequestException('Uma conta não pode ficar abaixo de uma das suas subcontas');
      }
      visited.add(current);
      const node: { parentId: string | null } | null = await this.prisma.chartAccount.findUnique({
        where: { id: current },
        select: { parentId: true },
      });
      current = node?.parentId ?? null;
    }
  }

  async create(companyId: string, dto: ChartAccountDto) {
    if (dto.parentId) {
      await this.assertValidParent(companyId, dto.parentId);
      await this.demoteToGroup(dto.parentId);
    }
    return this.prisma.chartAccount.create({
      data: {
        companyId,
        parentId: dto.parentId ?? null,
        code: dto.code ?? null,
        name: dto.name,
        nature: dto.nature ?? null,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateChartAccountDto) {
    const account = await this.prisma.chartAccount.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Conta não encontrada');
    await assertUserBelongsToCompany(this.prisma, userId, account.companyId);

    if (dto.parentId === id) {
      throw new BadRequestException('Uma conta não pode ser pai de si mesma');
    }
    if (dto.parentId) {
      await this.assertValidParent(account.companyId, dto.parentId);
      await this.assertNotDescendant(id, dto.parentId);
      await this.demoteToGroup(dto.parentId);
    }

    return this.prisma.chartAccount.update({
      where: { id },
      data: {
        name: dto.name,
        code: dto.code,
        nature: dto.nature,
        parentId: dto.parentId,
        isActive: dto.isActive,
      },
    });
  }

  async remove(userId: string, id: string) {
    const account = await this.prisma.chartAccount.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Conta não encontrada');
    await assertUserBelongsToCompany(this.prisma, userId, account.companyId);

    const [childCount, categoryCount] = await Promise.all([
      this.prisma.chartAccount.count({ where: { parentId: id } }),
      this.prisma.category.count({ where: { chartAccountId: id } }),
    ]);

    if (childCount > 0) {
      throw new BadRequestException('Remova ou mova as subcontas antes de excluir esta conta');
    }
    if (categoryCount > 0) {
      throw new BadRequestException('Existem categorias usando esta conta — desative-a em vez de excluir');
    }

    await this.prisma.chartAccount.delete({ where: { id } });
    return { success: true };
  }

  /** Relatório de Plano de Contas: dump simples do cadastro (não é a árvore financeira). */
  async exportList(
    companyId: string,
    format: 'csv' | 'xlsx',
  ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
    const accounts = await this.prisma.chartAccount.findMany({
      where: { companyId },
      orderBy: [{ code: 'asc' }, { name: 'asc' }],
    });
    const byId = new Map(accounts.map((a) => [a.id, a]));
    const headers = ['Código', 'Nome', 'Conta pai', 'Natureza', 'Ativa'];
    const rows = accounts.map((a) => [
      a.code ?? '',
      a.name,
      a.parentId ? (byId.get(a.parentId)?.name ?? '') : '',
      a.nature ? CHART_ACCOUNT_NATURE_LABELS[a.nature] : '',
      a.isActive ? 'Sim' : 'Não',
    ]);

    if (format === 'xlsx') {
      const buffer = await buildXlsxBuffer(headers, rows, 'Plano de Contas');
      return {
        buffer,
        filename: 'plano-de-contas-cadastro.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }
    const buffer = await buildCsvBuffer(headers, rows);
    return { buffer, filename: 'plano-de-contas-cadastro.csv', contentType: 'text/csv; charset=utf-8' };
  }
}
