import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { savingGoalService } from "@/services/saving-goal.service";
import {
  CreateSavingGoalInput,
  SavingContributionInput,
  SavingContributionQuery,
  SavingGoalQuery,
  UpdateSavingContributionInput,
  UpdateSavingGoalInput,
} from "@/types/saving-goal";
import { walletKeys } from "./use-wallets";
import { reportKeys } from "./use-reports";

export const savingGoalKeys = {
  all: ["saving-goals"] as const,
  lists: () => [...savingGoalKeys.all, "list"] as const,
  list: (query: SavingGoalQuery) => [...savingGoalKeys.lists(), query] as const,
  details: () => [...savingGoalKeys.all, "detail"] as const,
  detail: (id: string) => [...savingGoalKeys.details(), id] as const,
  contributions: (id: string) => [...savingGoalKeys.detail(id), "contributions"] as const,
  contributionList: (id: string, query: SavingContributionQuery) => [...savingGoalKeys.contributions(id), query] as const,
};

export function useSavingGoals(query: SavingGoalQuery) {
  return useQuery({
    queryKey: savingGoalKeys.list(query),
    queryFn: () => savingGoalService.getGoals(query),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useSavingGoal(id: string) {
  return useQuery({
    queryKey: savingGoalKeys.detail(id),
    queryFn: () => savingGoalService.getGoal(id),
    enabled: Boolean(id),
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useSavingContributions(id: string, query: SavingContributionQuery) {
  return useQuery({
    queryKey: savingGoalKeys.contributionList(id, query),
    queryFn: () => savingGoalService.getContributions(id, query),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useCreateSavingGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSavingGoalInput) => savingGoalService.createGoal(input),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: savingGoalKeys.lists() }),
  });
}

export function useUpdateSavingGoal(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSavingGoalInput) => savingGoalService.updateGoal(id, input),
    onSuccess: async (response) => {
      queryClient.setQueryData(savingGoalKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: savingGoalKeys.lists() });
    },
  });
}

function useSavingGoalAction(action: (id: string) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: savingGoalKeys.all }),
  });
}

export function useArchiveSavingGoal() {
  return useSavingGoalAction(savingGoalService.archiveGoal);
}

export function useRestoreSavingGoal() {
  return useSavingGoalAction(savingGoalService.restoreGoal);
}

function useContributionMutation(id: string) {
  const queryClient = useQueryClient();
  return async (goalResponse: { success: boolean; data: { goal: unknown } }) => {
    queryClient.setQueryData(savingGoalKeys.detail(id), {
      success: goalResponse.success,
      data: goalResponse.data.goal,
    });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: savingGoalKeys.contributions(id) }),
      queryClient.invalidateQueries({ queryKey: savingGoalKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: walletKeys.all }),
      queryClient.invalidateQueries({ queryKey: reportKeys.all }),
    ]);
  };
}

export function useCreateSavingContribution(
  id: string,
  options?: { getIdempotencyKey?: () => string },
) {
  const sync = useContributionMutation(id);
  return useMutation({
    mutationFn: (input: SavingContributionInput) =>
      savingGoalService.createContribution(id, input, options?.getIdempotencyKey?.()),
    onSuccess: sync,
  });
}

export function useUpdateSavingContribution(id: string) {
  const sync = useContributionMutation(id);
  return useMutation({
    mutationFn: ({ contributionId, input }: { contributionId: string; input: UpdateSavingContributionInput }) =>
      savingGoalService.updateContribution(id, contributionId, input),
    onSuccess: sync,
  });
}

export function useDeleteSavingContribution(id: string) {
  const sync = useContributionMutation(id);
  return useMutation({
    mutationFn: (contributionId: string) => savingGoalService.deleteContribution(id, contributionId),
    onSuccess: sync,
  });
}
