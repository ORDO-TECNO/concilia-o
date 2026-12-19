import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Category, CategoryKind, DFCLine } from '@prisma/client';
import { isDfcLineAllowedForKind, isNatureAllowedForKind } from '@conciliacao/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { assertUserBelongsToCompany } from '../../common/auth/company-membership';
import { assertAssignableChartAccount } from '../../common/domain/assignable';
import { CategoryDto, UpdateCategoryDto } from './dto/category.dto';

interface CategoryNode extends Category {
  children: CategoryNode[];
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(companyId: string, flat: boolean) {
    const categories = await this.prisma.category.findMany({
      where: { companyId, isActive: true },
      orderBy: { name: 'asc' },
    });

    if (flat) return categories;

    const byId = new Map<string, CategoryNode>();
    categories.forEach((c) => byId.set(c.id, { ...c, children: [] }));
    const roots: CategoryNode[] = [];
    byId.forEach((node) => {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  private assertKindMatchesLine(kind: CategoryKind, dfcLine: DFCLine | null | undefined) {
    if (dfcLine && !isDfcLineAllowedForKind(kind, dfcLine)) {
      throw new BadRequestException('A linha da DFC escolhida não é compatível com o tipo da categoria');
    }
  }

  /** Mesma ideia de assertKindMatchesLine, aplicada à conta do Plano de Contas. */
  private async assertKindMatchesNature(kind: CategoryKind, chartAccountId: string | null | undefined) {
    if (!chartAccountId) return;
    const account = await this.prisma.chartAccount.findUnique({
      where: { id: chartAccountId },
      select: { nature: true },
    });
    if (account?.nature && !isNatureAllowedForKind(kind, account.nature)) {
      throw new BadRequestException('A conta do plano de contas escolhida não é compatível com o tipo da categoria');
    }
  }

  /**
   * Só folhas recebem lançamentos e só folhas têm linha da DFC. Uma folha que
   * ganha a primeira subcategoria vira agrupadora: não pode ter lançamentos
   * nem regras apontando para ela, e perde a linha da DFC.
   */
  private async assertValidParent(companyId: string, parentId: string) {
    const parent = await this.prisma.category.findUnique({ where: { id: parentId } });
    if (!parent || parent.companyId !== companyId) {
      throw new BadRequestException('Categoria pai inválida');
    }
    const [transactionCount, ruleCount] = await Promise.all([
      this.prisma.transaction.count({ where: { categoryId: parentId } }),
      this.prisma.classificationRule.count({ where: { categoryId: parentId } }),
    ]);
    if (transactionCount > 0 || ruleCount > 0) {
      throw new BadRequestException(
        `"${parent.name}" já tem lançamentos ou regras — reclassifique-os antes de criar subcategorias nela`,
      );
    }
    return parent;
  }

  private async demoteToGroup(parentId: string) {
    await this.prisma.category.update({
      where: { id: parentId },
      data: { isGroup: true, dfcLine: null, chartAccountId: null },
    });
  }

  /**
   * Mover uma categoria para debaixo de um dos seus descendentes criaria um
   * ciclo — e categorias em ciclo somem da árvore (nenhuma vira raiz).
   * Sobe a partir do novo pai até a raiz procurando a própria categoria.
   */
  private async assertNotDescendant(categoryId: string, newParentId: string) {
    let current: string | null = newParentId;
    const visited = new Set<string>();
    while (current && !visited.has(current)) {
      if (current === categoryId) {
        throw new BadRequestException('Uma categoria não pode ficar abaixo de uma das suas subcategorias');
      }
      visited.add(current);
      const node: { parentId: string | null } | null = await this.prisma.category.findUnique({
        where: { id: current },
        select: { parentId: true },
      });
      current = node?.parentId ?? null;
    }
  }

  async create(companyId: string, dto: CategoryDto) {
    // Agrupadora declarada na criação não carrega link nenhum — mesma
    // limpeza que demoteToGroup faz quando a promoção é automática.
    const isGroup = dto.isGroup ?? false;
    const dfcLine = isGroup ? null : (dto.dfcLine ?? null);
    const chartAccountId = isGroup ? null : (dto.chartAccountId ?? null);

    this.assertKindMatchesLine(dto.kind, dfcLine);
    if (chartAccountId) {
      await assertAssignableChartAccount(this.prisma, companyId, chartAccountId);
      await this.assertKindMatchesNature(dto.kind, chartAccountId);
    }
    if (dto.parentId) {
      await this.assertValidParent(companyId, dto.parentId);
      await this.demoteToGroup(dto.parentId);
    }
    return this.prisma.category.create({
      data: {
        companyId,
        parentId: dto.parentId ?? null,
        name: dto.name,
        kind: dto.kind,
        isGroup,
        dfcLine,
        chartAccountId,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Categoria não encontrada');
    await assertUserBelongsToCompany(this.prisma, userId, category.companyId);

    const kind = dto.kind ?? category.kind;
    const isGroup = dto.isGroup !== undefined ? dto.isGroup : category.isGroup;
    const dfcLine = isGroup ? null : dto.dfcLine !== undefined ? dto.dfcLine : category.dfcLine;
    const chartAccountId = isGroup
      ? null
      : dto.chartAccountId !== undefined
        ? dto.chartAccountId
        : category.chartAccountId;

    this.assertKindMatchesLine(kind, dfcLine);
    if (chartAccountId) {
      await assertAssignableChartAccount(this.prisma, category.companyId, chartAccountId);
      await this.assertKindMatchesNature(kind, chartAccountId);
    }
    if (dto.parentId === id) {
      throw new BadRequestException('Uma categoria não pode ser pai de si mesma');
    }
    if (dto.parentId) {
      await this.assertValidParent(category.companyId, dto.parentId);
      await this.assertNotDescendant(id, dto.parentId);
      await this.demoteToGroup(dto.parentId);
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        name: dto.name,
        kind: dto.kind,
        isGroup,
        dfcLine,
        chartAccountId,
        parentId: dto.parentId,
        isActive: dto.isActive,
      },
    });
  }

  async remove(userId: string, id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Categoria não encontrada');
    await assertUserBelongsToCompany(this.prisma, userId, category.companyId);

    const [childCount, transactionCount, ruleCount] = await Promise.all([
      this.prisma.category.count({ where: { parentId: id } }),
      this.prisma.transaction.count({ where: { categoryId: id } }),
      this.prisma.classificationRule.count({ where: { categoryId: id } }),
    ]);

    if (childCount > 0) {
      throw new BadRequestException('Remova ou mova as subcategorias antes de excluir esta categoria');
    }
    if (transactionCount > 0) {
      throw new BadRequestException('Existem lançamentos usando esta categoria — desative-a em vez de excluir');
    }

    if (ruleCount > 0) {
      throw new BadRequestException('Existem regras de classificação usando esta categoria — ajuste-as antes de excluir');
    }
    await this.prisma.category.delete({ where: { id } });
    return { success: true };
  }
}
