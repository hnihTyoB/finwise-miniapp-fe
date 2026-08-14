import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { budgetService } from "@/services/budget.service";
import { BudgetQuery, CreateBudgetInput, UpdateBudgetInput } from "@/types/budget";

export const budgetKeys = {
  all: ["budgets"] as const,
  lists: () => [...budgetKeys.all, "list"] as const,
  list: (query: BudgetQuery) => [...budgetKeys.lists(), query] as const,
  details: () => [...budgetKeys.all, "detail"] as const,
  detail: (id: string) => [...budgetKeys.details(), id] as const,
};

export function useBudgets(query: BudgetQuery) {
  return useQuery({
    queryKey: budgetKeys.list(query),
    queryFn: () => budgetService.getBudgets(query),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useBudget(id: string) {
  return useQuery({
    queryKey: budgetKeys.detail(id),
    queryFn: () => budgetService.getBudget(id),
    enabled: Boolean(id),
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBudgetInput) => budgetService.createBudget(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });
}

export function useUpdateBudget(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateBudgetInput) => budgetService.updateBudget(id, input),
    onSuccess: async (response) => {
      queryClient.setQueryData(budgetKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: budgetKeys.lists() });
    },
  });
}

function useBudgetAction(action: (id: string) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });
}

export function useArchiveBudget() {
  return useBudgetAction(budgetService.archiveBudget);
}

export function useRestoreBudget() {
  return useBudgetAction(budgetService.restoreBudget);
}
