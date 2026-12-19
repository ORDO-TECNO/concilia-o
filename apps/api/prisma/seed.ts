import { PrismaClient, CategoryKind, ChartAccountNature, DFCLine } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface CategorySeed {
  name: string;
  kind: CategoryKind;
  dfcLine?: DFCLine;
  children?: CategorySeed[];
}

const CATEGORY_TREE: CategorySeed[] = [
  {
    name: 'Receita Operacional',
    kind: CategoryKind.RECEITA,
    children: [
      { name: 'Recebimento de Clientes', kind: CategoryKind.RECEITA, dfcLine: DFCLine.RECEBIMENTOS_CLIENTES },
      { name: 'Outras Receitas', kind: CategoryKind.RECEITA, dfcLine: DFCLine.OUTRAS_RECEITAS },
    ],
  },
  {
    name: 'Despesas Operacionais',
    kind: CategoryKind.DESPESA,
    children: [
      { name: 'Matéria-Prima', kind: CategoryKind.DESPESA, dfcLine: DFCLine.MATERIA_PRIMA },
      { name: 'Folha de Pagamento', kind: CategoryKind.DESPESA, dfcLine: DFCLine.FOLHA },
      { name: 'Impostos', kind: CategoryKind.DESPESA, dfcLine: DFCLine.IMPOSTOS },
      {
        name: 'Serviços de Terceiros',
        kind: CategoryKind.DESPESA,
        dfcLine: DFCLine.SERVICOS,
      },
      {
        name: 'Comercial',
        kind: CategoryKind.DESPESA,
        children: [
          { name: 'Marketing', kind: CategoryKind.DESPESA, dfcLine: DFCLine.COMERCIAL },
          { name: 'Frete', kind: CategoryKind.DESPESA, dfcLine: DFCLine.COMERCIAL },
        ],
      },
      {
        name: 'Administrativo',
        kind: CategoryKind.DESPESA,
        dfcLine: DFCLine.ADMINISTRATIVO,
      },
      {
        name: 'Despesas Fixas',
        kind: CategoryKind.DESPESA,
        children: [
          { name: 'Aluguel', kind: CategoryKind.DESPESA, dfcLine: DFCLine.DESPESAS_FIXAS },
          { name: 'Energia', kind: CategoryKind.DESPESA, dfcLine: DFCLine.DESPESAS_FIXAS },
          { name: 'Internet', kind: CategoryKind.DESPESA, dfcLine: DFCLine.DESPESAS_FIXAS },
        ],
      },
    ],
  },
  {
    name: 'Investimentos',
    kind: CategoryKind.INVESTIMENTO,
    children: [
      { name: 'Aplicações Financeiras', kind: CategoryKind.INVESTIMENTO, dfcLine: DFCLine.APLICACOES },
      { name: 'Resgates / Venda de Ativos', kind: CategoryKind.INVESTIMENTO, dfcLine: DFCLine.VENDA_ATIVOS },
      { name: 'Compra de Máquinas', kind: CategoryKind.INVESTIMENTO, dfcLine: DFCLine.COMPRA_MAQUINAS },
      { name: 'Veículos', kind: CategoryKind.INVESTIMENTO, dfcLine: DFCLine.COMPRA_VEICULOS },
      { name: 'Imóveis', kind: CategoryKind.INVESTIMENTO, dfcLine: DFCLine.IMOVEIS },
    ],
  },
  {
    name: 'Financiamentos',
    kind: CategoryKind.FINANCIAMENTO,
    children: [
      { name: 'Empréstimos / Antecipação', kind: CategoryKind.FINANCIAMENTO, dfcLine: DFCLine.EMPRESTIMOS },
      {
        name: 'Parcelas, Juros e Amortização',
        kind: CategoryKind.FINANCIAMENTO,
        dfcLine: DFCLine.PARCELAMENTOS,
      },
      { name: 'Capital Social', kind: CategoryKind.FINANCIAMENTO, dfcLine: DFCLine.CAPITAL },
      { name: 'Dividendos', kind: CategoryKind.FINANCIAMENTO, dfcLine: DFCLine.DIVIDENDOS },
    ],
  },
];

interface ChartAccountSeed {
  code?: string;
  name: string;
  nature?: ChartAccountNature;
  children?: ChartAccountSeed[];
}

const CHART_ACCOUNT_TREE: ChartAccountSeed[] = [
  {
    code: '3',
    name: 'Receitas',
    children: [
      {
        code: '3.1',
        name: 'Receitas Operacionais',
        children: [
          { code: '3.1.01', name: 'Venda de Produtos', nature: ChartAccountNature.RECEITA },
          { code: '3.1.02', name: 'Prestação de Serviços', nature: ChartAccountNature.RECEITA },
          { code: '3.1.03', name: 'Recebimento de Clientes', nature: ChartAccountNature.RECEITA },
        ],
      },
      {
        code: '3.2',
        name: 'Receitas Não Operacionais',
        children: [
          { code: '3.2.01', name: 'Rendimentos Financeiros', nature: ChartAccountNature.RECEITA },
          { code: '3.2.02', name: 'Outras Receitas', nature: ChartAccountNature.RECEITA },
        ],
      },
    ],
  },
  {
    code: '4',
    name: 'Custos',
    children: [
      {
        code: '4.1',
        name: 'Custo de Mercadorias e Serviços',
        children: [
          { code: '4.1.01', name: 'Compra de Mercadorias', nature: ChartAccountNature.CUSTO },
          { code: '4.1.02', name: 'Matéria-Prima', nature: ChartAccountNature.CUSTO },
          { code: '4.1.03', name: 'Frete sobre Compras', nature: ChartAccountNature.CUSTO },
          { code: '4.1.04', name: 'Embalagens', nature: ChartAccountNature.CUSTO },
        ],
      },
    ],
  },
  {
    code: '5',
    name: 'Despesas',
    children: [
      {
        code: '5.1',
        name: 'Despesas Administrativas',
        children: [
          { code: '5.1.01', name: 'Aluguel', nature: ChartAccountNature.DESPESA },
          { code: '5.1.02', name: 'Água, Luz e Telefone', nature: ChartAccountNature.DESPESA },
          { code: '5.1.03', name: 'Material de Escritório', nature: ChartAccountNature.DESPESA },
          { code: '5.1.04', name: 'Software e Assinaturas', nature: ChartAccountNature.DESPESA },
          { code: '5.1.05', name: 'Contabilidade e Controladoria', nature: ChartAccountNature.DESPESA },
        ],
      },
      {
        code: '5.2',
        name: 'Despesas com Pessoal',
        children: [
          { code: '5.2.01', name: 'Salários e Ordenados', nature: ChartAccountNature.DESPESA },
          { code: '5.2.02', name: 'Encargos Sociais', nature: ChartAccountNature.DESPESA },
          { code: '5.2.03', name: 'Benefícios', nature: ChartAccountNature.DESPESA },
          { code: '5.2.04', name: 'Pró-labore', nature: ChartAccountNature.DESPESA },
        ],
      },
      {
        code: '5.3',
        name: 'Despesas Comerciais',
        children: [
          { code: '5.3.01', name: 'Marketing e Publicidade', nature: ChartAccountNature.DESPESA },
          { code: '5.3.02', name: 'Comissões sobre Vendas', nature: ChartAccountNature.DESPESA },
        ],
      },
      {
        code: '5.4',
        name: 'Despesas Financeiras',
        children: [
          { code: '5.4.01', name: 'Juros e Multas', nature: ChartAccountNature.DESPESA },
          { code: '5.4.02', name: 'Tarifas Bancárias', nature: ChartAccountNature.DESPESA },
          { code: '5.4.03', name: 'IOF', nature: ChartAccountNature.DESPESA },
        ],
      },
      {
        code: '5.5',
        name: 'Despesas Gerais',
        children: [
          { code: '5.5.01', name: 'Manutenção e Reparos', nature: ChartAccountNature.DESPESA },
          { code: '5.5.02', name: 'Outras Despesas Operacionais', nature: ChartAccountNature.DESPESA },
        ],
      },
    ],
  },
  {
    code: '6',
    name: 'Impostos',
    children: [
      { code: '6.01', name: 'Impostos sobre Vendas (ICMS/PIS/COFINS/ISS)', nature: ChartAccountNature.IMPOSTO },
      { code: '6.02', name: 'Impostos sobre o Lucro (IRPJ/CSLL)', nature: ChartAccountNature.IMPOSTO },
      { code: '6.03', name: 'Simples Nacional', nature: ChartAccountNature.IMPOSTO },
    ],
  },
  {
    code: '7',
    name: 'Investimentos',
    children: [
      { code: '7.01', name: 'Aquisição de Imobilizado', nature: ChartAccountNature.INVESTIMENTO },
      { code: '7.02', name: 'Aplicações Financeiras', nature: ChartAccountNature.INVESTIMENTO },
    ],
  },
  {
    code: '8',
    name: 'Financiamentos',
    children: [
      { code: '8.01', name: 'Captação de Empréstimos', nature: ChartAccountNature.FINANCIAMENTO },
      { code: '8.02', name: 'Amortização de Empréstimos', nature: ChartAccountNature.FINANCIAMENTO },
      { code: '8.03', name: 'Aporte de Sócios', nature: ChartAccountNature.FINANCIAMENTO },
    ],
  },
];

const COST_CENTERS = ['Administrativo', 'Comercial', 'Produção'];

async function createChartAccountTree(companyId: string, nodes: ChartAccountSeed[], parentId: string | null) {
  for (const node of nodes) {
    const created = await prisma.chartAccount.create({
      data: {
        companyId,
        parentId,
        code: node.code ?? null,
        name: node.name,
        // Só folhas têm natureza; agrupadoras ficam nulas.
        nature: node.children?.length ? null : (node.nature ?? null),
      },
    });
    if (node.children?.length) {
      await createChartAccountTree(companyId, node.children, created.id);
    }
  }
}

async function createCategoryTree(companyId: string, nodes: CategorySeed[], parentId: string | null) {
  for (const node of nodes) {
    const created = await prisma.category.create({
      data: {
        companyId,
        parentId,
        name: node.name,
        kind: node.kind,
        // Só folhas têm linha da DFC; agrupadoras ficam nulas.
        dfcLine: node.children?.length ? null : (node.dfcLine ?? null),
      },
    });
    if (node.children?.length) {
      await createCategoryTree(companyId, node.children, created.id);
    }
  }
}

async function main() {
  const passwordHash = await bcrypt.hash('demo12345', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@conciliacao.dev' },
    update: {},
    create: {
      name: 'Usuário Demo',
      email: 'demo@conciliacao.dev',
      passwordHash,
    },
  });

  const company = await prisma.company.upsert({
    where: { cnpj: '00000000000191' },
    update: {},
    create: {
      name: 'Empresa Demo Ltda',
      cnpj: '00000000000191',
    },
  });

  await prisma.userCompany.upsert({
    where: { userId_companyId: { userId: user.id, companyId: company.id } },
    update: {},
    create: { userId: user.id, companyId: company.id, role: 'ADMIN' },
  });

  await prisma.bankAccount.upsert({
    where: {
      companyId_bankCode_agencia_conta: {
        companyId: company.id,
        bankCode: '341',
        agencia: '0001',
        conta: '12345-6',
      },
    },
    update: {},
    create: {
      companyId: company.id,
      bankCode: '341',
      bankName: 'Itaú Unibanco',
      agencia: '0001',
      conta: '12345-6',
      contaDigito: '6',
      apelido: 'Conta Principal',
    },
  });

  const existingCategories = await prisma.category.count({ where: { companyId: company.id } });
  if (existingCategories === 0) {
    await createCategoryTree(company.id, CATEGORY_TREE, null);
  }

  // Gate independente do das categorias: roda mesmo que a empresa já tivesse
  // categorias de uma seed anterior a este recurso.
  const existingChartAccounts = await prisma.chartAccount.count({ where: { companyId: company.id } });
  if (existingChartAccounts === 0) {
    await createChartAccountTree(company.id, CHART_ACCOUNT_TREE, null);
    await prisma.costCenter.createMany({
      data: COST_CENTERS.map((name) => ({ companyId: company.id, name })),
    });

    // Linka algumas categorias-folha ao Plano de Contas recém-criado, pra dar
    // pra ver o relatório de /relatorios funcionando sem cadastrar nada à mão.
    const linkCategoryToChartAccount = async (categoryName: string, chartAccountName: string) => {
      const [category, chartAccount] = await Promise.all([
        prisma.category.findFirst({ where: { companyId: company.id, name: categoryName } }),
        prisma.chartAccount.findFirst({ where: { companyId: company.id, name: chartAccountName } }),
      ]);
      if (category && chartAccount) {
        await prisma.category.update({ where: { id: category.id }, data: { chartAccountId: chartAccount.id } });
      }
    };
    await linkCategoryToChartAccount('Recebimento de Clientes', 'Recebimento de Clientes');
    await linkCategoryToChartAccount('Matéria-Prima', 'Matéria-Prima');
    await linkCategoryToChartAccount('Administrativo', 'Contabilidade e Controladoria');
    await linkCategoryToChartAccount('Impostos', 'Impostos sobre Vendas (ICMS/PIS/COFINS/ISS)');
  }

  // eslint-disable-next-line no-console
  console.log('Seed concluído:', { userEmail: user.email, companyId: company.id });
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
