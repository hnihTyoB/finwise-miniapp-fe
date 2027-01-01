import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { transactionService } from "@/services/transaction.service";
import { CreateTransactionInput, TransactionQuery, UpdateTransactionInput } from "@/types/transaction";
import { walletKeys } from "./use-wallets";
import { budgetKeys } from "./use-budgets";
import { reportKeys } from "./use-reports";
import { FORECAST_QUERY_KEYS } from "./use-forecast";

export const transactionKeys = {
  all: ["transactions"] as const,
  lists: () => [...transactionKeys.all, "list"] as const,
  list: (query: TransactionQuery) => [...transactionKeys.lists(), query] as const,
  details: () => [...transactionKeys.all, "detail"] as const,
  detail: (id: string) => [...transactionKeys.details(), id] as const,
};

export function useTransactions(query: TransactionQuery) {
  return useQuery({
    queryKey: transactionKeys.list(query),
    queryFn: () => transactionService.getTransactions(query),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: transactionKeys.detail(id),
    queryFn: () => transactionService.getTransaction(id),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function useCreateTransaction(options?: { getIdempotencyKey?: () => string }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTransactionInput) =>
      transactionService.createTransaction(input, options?.getIdempotencyKey?.()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
        queryClient.invalidateQueries({ queryKey: FORECAST_QUERY_KEYS.all }),
      ]);
    },
  });
}

export function useUpdateTransaction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTransactionInput) => transactionService.updateTransaction(id, input),
    onSuccess: async (response) => {
      queryClient.setQueryData(transactionKeys.detail(id), response);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
        queryClient.invalidateQueries({ queryKey: FORECAST_QUERY_KEYS.all }),
      ]);
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionService.deleteTransaction(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
        queryClient.invalidateQueries({ queryKey: FORECAST_QUERY_KEYS.all }),
      ]);
    },
  });
}

export function useUploadReceipt(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => transactionService.uploadReceipt(id, file),
    onSuccess: async (response) => {
      queryClient.setQueryData(transactionKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: transactionKeys.lists() });
    },
  });
}

export function useDeleteReceipt(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => transactionService.deleteReceipt(id),
    onSuccess: async (response) => {
      queryClient.setQueryData(transactionKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: transactionKeys.lists() });
    },
  });
}
