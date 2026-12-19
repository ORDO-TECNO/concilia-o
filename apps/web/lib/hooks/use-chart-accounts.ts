import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { invalidateTransactionViews } from './invalidate';
import type { ChartAccountNature } from '@conciliacao/shared';

export interface ChartAccountNode {
  id: string;
  companyId: string;
  parentId: string | null;
  code: string | null;
  name: string;
  nature: ChartAccountNature | null;
  isActive: boolean;
  children: ChartAccountNode[];
}

export interface ChartAccountInput {
  parentId?: string | null;
  code?: string | null;
  name: string;
  nature?: ChartAccountNature | null;
}

export function useChartAccountTree(companyId: string | null) {
  return useQuery({
    queryKey: ['chart-accounts', companyId, 'tree'],
    queryFn: () => apiFetch<ChartAccountNode[]>(`/companies/${companyId}/chart-accounts`),
    enabled: !!companyId,
  });
}

export function useChartAccountsFlat(companyId: string | null) {
  return useQuery({
    queryKey: ['chart-accounts', companyId, 'flat'],
    queryFn: () => apiFetch<ChartAccountNode[]>(`/companies/${companyId}/chart-accounts?flat=true`),
    enabled: !!companyId,
  });
}

export function useCreateChartAccount(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChartAccountInput) =>
      apiFetch(`/companies/${companyId}/chart-accounts`, { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chart-accounts', companyId] }),
  });
}

export function useUpdateChartAccount(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ChartAccountInput> & { isActive?: boolean } }) =>
      apiFetch(`/chart-accounts/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chart-accounts', companyId] });
      invalidateTransactionViews(queryClient, companyId);
    },
  });
}

export function useDeleteChartAccount(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/chart-accounts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chart-accounts', companyId] });
      invalidateTransactionViews(queryClient, companyId);
    },
  });
}
