import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recurringTransactionService } from "@/services/recurring-transaction.service";
import {
  ConvertSubscriptionToRecurringInput,
  RecurringTransactionInput,
  RecurringTransactionQuery,
  UpdateRecurringTransactionInput,
} from "@/types/recurring-transaction";
import { SUBSCRIPTION_QUERY_KEYS } from "./use-subscriptions";

export const recurringTransactionKeys = {
  all: ["recurring-transactions"] as const,
  lists: () => [...recurringTransactionKeys.all, "list"] as const,
  list: (query: RecurringTransactionQuery) => [...recurringTransactionKeys.lists(), query] as const,
  detail: (id: string) => [...recurringTransactionKeys.all, id] as const,
  preview: (id: string) => [...recurringTransactionKeys.all, id, "preview"] as const,
  history: (id: string) => [...recurringTransactionKeys.all, id, "history"] as const,
};

export function useRecurringTransactions(query: RecurringTransactionQuery, enabled = true) {
  return useQuery({
    queryKey: recurringTransactionKeys.list(query),
    queryFn: () => recurringTransactionService.list(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useRecurringTransaction(id: string, enabled = true) {
  return useQuery({
    queryKey: recurringTransactionKeys.detail(id),
    queryFn: () => recurringTransactionService.getById(id),
    enabled: enabled && Boolean(id),
  });
}

export function useRecurringPreview(id: string, enabled: boolean) {
  return useQuery({
    queryKey: recurringTransactionKeys.preview(id),
    queryFn: () => recurringTransactionService.preview(id),
    enabled: enabled && Boolean(id),
  });
}

export function useRecurringHistory(id: string, enabled: boolean) {
  return useQuery({
    queryKey: recurringTransactionKeys.history(id),
    queryFn: () => recurringTransactionService.history(id),
    enabled: enabled && Boolean(id),
  });
}

function useScheduleMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: recurringTransactionKeys.all });
    },
  });
}

export function useCreateRecurringTransaction() {
  return useScheduleMutation((input: RecurringTransactionInput) => recurringTransactionService.create(input));
}

export function useUpdateRecurringTransaction() {
  return useScheduleMutation(({ id, input }: { id: string; input: UpdateRecurringTransactionInput }) => recurringTransactionService.update(id, input));
}

export function usePauseRecurringTransaction() {
  return useScheduleMutation((id: string) => recurringTransactionService.pause(id));
}

export function useResumeRecurringTransaction() {
  return useScheduleMutation((id: string) => recurringTransactionService.resume(id));
}

export function useDeleteRecurringTransaction() {
  return useScheduleMutation((id: string) => recurringTransactionService.remove(id));
}

export function useConvertSubscriptionToRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ConvertSubscriptionToRecurringInput) => recurringTransactionService.convertSubscription(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: recurringTransactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_QUERY_KEYS.all }),
      ]);
    },
  });
}
