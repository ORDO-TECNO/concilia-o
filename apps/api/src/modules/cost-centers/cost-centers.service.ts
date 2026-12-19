import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { assertUserBelongsToCompany } from '../../common/auth/company-membership';
import { CostCenterDto, UpdateCostCenterDto } from './dto/cost-center.dto';
import { buildCsvBuffer, buildXlsxBuffer } from '../../common/export/table-export';

@Injectable()
export class CostCentersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(companyId: string, search?: string) {
    return this.prisma.costCenter.findMany({
      where: {
        companyId,
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(companyId: string, dto: CostCenterDto) {
    return this.prisma.costCenter.create({
      data: {
        companyId,
        name: dto.name,
        code: dto.code ?? null,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateCostCenterDto) {
    const costCenter = await this.prisma.costCenter.findUnique({ where: { id } });
    if (!costCenter) throw new NotFoundException('Centro de custo não encontrado');
    await assertUserBelongsToCompany(this.prisma, userId, costCenter.companyId);

    return this.prisma.costCenter.update({
      where: { id },
      data: { name: dto.name, code: dto.code, isActive: dto.isActive },
    });
  }

  async remove(userId: string, id: string) {
    const costCenter = await this.prisma.costCenter.findUnique({ where: { id } });
    if (!costCenter) throw new NotFoundException('Centro de custo não encontrado');
    await assertUserBelongsToCompany(this.prisma, userId, costCenter.companyId);

    const transactionCount = await this.prisma.transaction.count({ where: { costCenterId: id } });
    if (transactionCount > 0) {
      throw new BadRequestException('Existem lançamentos usando este centro de custo — desative-o em vez de excluir');
    }

    await this.prisma.costCenter.delete({ where: { id } });
    return { success: true };
  }

  /** Relatório de Centro de Custo: dump simples do cadastro. */
  async exportList(
    companyId: string,
    format: 'csv' | 'xlsx',
  ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
    const costCenters = await this.prisma.costCenter.findMany({
      where: { companyId },
      orderBy: [{ code: 'asc' }, { name: 'asc' }],
    });
    const headers = ['Código', 'Nome', 'Ativo'];
    const rows = costCenters.map((c) => [c.code ?? '', c.name, c.isActive ? 'Sim' : 'Não']);

    if (format === 'xlsx') {
      const buffer = await buildXlsxBuffer(headers, rows, 'Centros de Custo');
      return {
        buffer,
        filename: 'centros-de-custo-cadastro.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }
    const buffer = await buildCsvBuffer(headers, rows);
    return { buffer, filename: 'centros-de-custo-cadastro.csv', contentType: 'text/csv; charset=utf-8' };
  }
}
