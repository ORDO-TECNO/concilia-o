import type { QueryClient } from '@tanstack/react-query';

/**
 * Tudo que deriva dos lançamentos: a grade, a DFC, os relatórios e o
 * dashboard. Qualquer mutação que muda valor, status ou classificação de
 * lançamento invalida os quatro.
 */
export function invalidateTransactionViews(queryClient: QueryClient, companyId: string | null) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['transactions', companyId] }),
    queryClient.invalidateQueries({ queryKey: ['dfc', companyId] }),
    queryClient.invalidateQueries({ queryKey: ['reports', companyId] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard', companyId] }),
  ]);
}
