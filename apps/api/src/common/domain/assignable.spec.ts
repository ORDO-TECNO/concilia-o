import { BadRequestException } from '@nestjs/common';
import {
  assertAssignableCategory,
  assertAssignableChartAccount,
  assertCostCenterBelongsToCompany,
  assertPartyBelongsToCompany,
} from './assignable';

function db(category: unknown, party: unknown = null) {
  return {
    category: { findUnique: jest.fn().mockResolvedValue(category) },
    party: { findUnique: jest.fn().mockResolvedValue(party) },
  } as never;
}

function chartAccountDb(chartAccount: unknown) {
  return { chartAccount: { findUnique: jest.fn().mockResolvedValue(chartAccount) } } as never;
}

function costCenterDb(costCenter: unknown) {
  return { costCenter: { findUnique: jest.fn().mockResolvedValue(costCenter) } } as never;
}

const leaf = { companyId: 'co-1', isActive: true, isGroup: false, name: 'Folha', _count: { children: 0 } };

describe('assertAssignableCategory', () => {
  it('aceita folha ativa da mesma empresa, com ou sem linha da DFC', async () => {
    await expect(assertAssignableCategory(db(leaf), 'co-1', 'cat')).resolves.toBeUndefined();
  });

  it.each([
    ['inexistente', null],
    ['de outra empresa', { ...leaf, companyId: 'co-2' }],
    ['inativa', { ...leaf, isActive: false }],
    ['agrupadora (tem filhas)', { ...leaf, _count: { children: 2 } }],
    ['agrupadora declarada (isGroup, sem filhas ainda)', { ...leaf, isGroup: true }],
  ])('rejeita categoria %s', async (_label, category) => {
    await expect(assertAssignableCategory(db(category), 'co-1', 'cat')).rejects.toThrow(BadRequestException);
  });
});

describe('assertPartyBelongsToCompany', () => {
  it('aceita parte da mesma empresa', async () => {
    await expect(assertPartyBelongsToCompany(db(null, { companyId: 'co-1' }), 'co-1', 'p')).resolves.toBeUndefined();
  });

  it('rejeita parte de outra empresa', async () => {
    await expect(assertPartyBelongsToCompany(db(null, { companyId: 'co-2' }), 'co-1', 'p')).rejects.toThrow(
      BadRequestException,
    );
  });
});

const leafAccount = { companyId: 'co-1', isActive: true, nature: 'RECEITA', name: 'Receita Operacional', _count: { children: 0 } };

describe('assertAssignableChartAccount', () => {
  it('aceita conta-folha ativa da mesma empresa com natureza', async () => {
    await expect(assertAssignableChartAccount(chartAccountDb(leafAccount), 'co-1', 'acc')).resolves.toBeUndefined();
  });

  it.each([
    ['inexistente', null],
    ['de outra empresa', { ...leafAccount, companyId: 'co-2' }],
    ['inativa', { ...leafAccount, isActive: false }],
    ['agrupadora (tem filhas)', { ...leafAccount, _count: { children: 2 } }],
    ['sem natureza', { ...leafAccount, nature: null }],
  ])('rejeita conta %s', async (_label, account) => {
    await expect(assertAssignableChartAccount(chartAccountDb(account), 'co-1', 'acc')).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('assertCostCenterBelongsToCompany', () => {
  it('aceita centro de custo da mesma empresa', async () => {
    await expect(
      assertCostCenterBelongsToCompany(costCenterDb({ companyId: 'co-1' }), 'co-1', 'cc'),
    ).resolves.toBeUndefined();
  });

  it('rejeita centro de custo de outra empresa', async () => {
    await expect(
      assertCostCenterBelongsToCompany(costCenterDb({ companyId: 'co-2' }), 'co-1', 'cc'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita centro de custo inexistente', async () => {
    await expect(assertCostCenterBelongsToCompany(costCenterDb(null), 'co-1', 'cc')).rejects.toThrow(
      BadRequestException,
    );
  });
});
