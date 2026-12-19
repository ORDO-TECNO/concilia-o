import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';

export interface CostCenter {
  id: string;
  companyId: string;
  name: string;
  code: string | null;
  isActive: boolean;
}

export interface CostCenterInput {
  name: string;
  code?: string;
}

export function useCostCenters(companyId: string | null, search?: string) {
  return useQuery({
    queryKey: ['cost-centers', companyId, search],
    queryFn: () =>
      apiFetch<CostCenter[]>(
        `/companies/${companyId}/cost-centers${search ? `?search=${encodeURIComponent(search)}` : ''}`,
      ),
    enabled: !!companyId,
  });
}

export function useCreateCostCenter(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CostCenterInput) =>
      apiFetch(`/companies/${companyId}/cost-centers`, { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cost-centers', companyId] }),
  });
}

export function useUpdateCostCenter(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CostCenterInput> & { isActive?: boolean } }) =>
      apiFetch(`/cost-centers/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cost-centers', companyId] }),
  });
}

export function useDeleteCostCenter(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/cost-centers/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cost-centers', companyId] }),
  });
}
