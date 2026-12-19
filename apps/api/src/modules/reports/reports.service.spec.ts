import { ReportsService } from './reports.service';
import { PrismaService } from '../../prisma/prisma.service';

interface GroupByRow {
  categoryId: string | null;
  competenceMonth: number;
  _sum: { amount: number | null };
}

interface CategoryRow {
  id: string;
  chartAccountId: string | null;
}

interface ChartAccountRow {
  id: string;
  parentId: string | null;
  code: string | null;
  name: string;
  nature: string | null;
  isActive: boolean;
}

function buildPrismaMock(groupedResult: GroupByRow[], categories: CategoryRow[], accounts: ChartAccountRow[]): PrismaService {
  return {
    transaction: {
      groupBy: jest.fn().mockResolvedValue(groupedResult),
    },
    category: {
      findMany: jest.fn().mockResolvedValue(categories),
    },
    chartAccount: {
      findMany: jest.fn().mockResolvedValue(accounts),
    },
  } as unknown as PrismaService;
}

const receitaOperacional: ChartAccountRow = {
  id: 'acc-receita',
  parentId: 'acc-receitas-grupo',
  code: '3.1',
  name: 'Receita Operacional',
  nature: 'RECEITA',
  isActive: true,
};
const receitasGrupo: ChartAccountRow = {
  id: 'acc-receitas-grupo',
  parentId: null,
  code: '3',
  name: 'Receitas',
  nature: null,
  isActive: true,
};
const impostos: ChartAccountRow = {
  id: 'acc-impostos',
  parentId: null,
  code: '4',
  name: 'Impostos',
  nature: 'IMPOSTO',
  isActive: true,
};

describe('ReportsService.getChartAccountsReport', () => {
  it('agrega valores por conta e soma subtotais bottom-up na árvore', async () => {
    const prisma = buildPrismaMock(
      [{ categoryId: 'cat-receita', competenceMonth: 5, _sum: { amount: 1500 } }],
      [{ id: 'cat-receita', chartAccountId: 'acc-receita' }],
      [receitaOperacional, receitasGrupo, impostos],
    );

    const service = new ReportsService(prisma);
    const report = await service.getChartAccountsReport('company-1', { year: 2026 });

    const grupo = report.tree.find((n) => n.id === 'acc-receitas-grupo')!;
    expect(grupo.monthly[4]).toBe(1500);
    expect(grupo.children[0].monthly[4]).toBe(1500);

    const semMovimento = report.tree.find((n) => n.id === 'acc-impostos')!;
    expect(semMovimento.total).toBe(0);
  });

  it('separa lançamentos categorizados sem conta do plano em "unclassified"', async () => {
    const prisma = buildPrismaMock(
      [{ categoryId: 'cat-sem-conta', competenceMonth: 1, _sum: { amount: -50 } }],
      [{ id: 'cat-sem-conta', chartAccountId: null }],
      [],
    );
    const report = await new ReportsService(prisma).getChartAccountsReport('company-1', { year: 2026 });
    expect(report.unclassified[0]).toBe(-50);
    expect(report.tree).toHaveLength(0);
  });

  it('poda a árvore por natureza, mantendo só os ramos com folhas compatíveis', async () => {
    const prisma = buildPrismaMock(
      [
        { categoryId: 'cat-receita', competenceMonth: 1, _sum: { amount: 100 } },
        { categoryId: 'cat-imposto', competenceMonth: 1, _sum: { amount: -10 } },
      ],
      [
        { id: 'cat-receita', chartAccountId: 'acc-receita' },
        { id: 'cat-imposto', chartAccountId: 'acc-impostos' },
      ],
      [receitaOperacional, receitasGrupo, impostos],
    );

    const report = await new ReportsService(prisma).getChartAccountsReport('company-1', {
      year: 2026,
      natures: ['RECEITA'] as never,
    });

    expect(report.tree.map((n) => n.id)).toEqual(['acc-receitas-grupo']);
    expect(report.totalByNature.RECEITA?.[0]).toBe(100);
    expect(report.totalByNature.IMPOSTO).toBeUndefined();
  });

  it('inclui contas inativas no cálculo (valor não some ao desativar a conta)', async () => {
    const inativa = { ...receitaOperacional, parentId: null, isActive: false };
    const prisma = buildPrismaMock(
      [{ categoryId: 'cat-receita', competenceMonth: 1, _sum: { amount: 200 } }],
      [{ id: 'cat-receita', chartAccountId: 'acc-receita' }],
      [inativa],
    );
    const report = await new ReportsService(prisma).getChartAccountsReport('company-1', { year: 2026 });
    expect(report.tree.find((n) => n.id === 'acc-receita')?.total).toBe(200);
  });
});
