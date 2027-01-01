import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { debtService } from "@/services/debt.service";
import {
  CreateDebtInput,
  DebtQuery,
  EarlySettlementInput,
  PayInstallmentInput,
  PreviewAmortizationInput,
  UpdateDebtInput,
} from "@/types/debt";
import { walletKeys } from "./use-wallets";

export const debtKeys = {
  all: ["debts"] as const,
  lists: () => [...debtKeys.all, "list"] as const,
  list: (query: DebtQuery) => [...debtKeys.lists(), query] as const,
  details: () => [...debtKeys.all, "detail"] as const,
  detail: (id: string) => [...debtKeys.details(), id] as const,
  preview: (input: PreviewAmortizationInput) => [...debtKeys.all, "preview", input] as const,
};

export function useDebts(query: DebtQuery = {}) {
  return useQuery({
    queryKey: debtKeys.list(query),
    queryFn: () => debtService.getDebts(query),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useDebt(id: string) {
  return useQuery({
    queryKey: debtKeys.detail(id),
    queryFn: () => debtService.getDebt(id),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useDebtPreview(input: PreviewAmortizationInput, enabled = true) {
  return useQuery({
    queryKey: debtKeys.preview(input),
    queryFn: () => debtService.previewAmortization(input),
    enabled: enabled && input.principal > 0 && input.termMonths > 0,
    staleTime: 60_000,
  });
}

export function useCreateDebt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDebtInput) => debtService.createDebt(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: debtKeys.all });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useUpdateDebt(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateDebtInput) => debtService.updateDebt(id, input),
    onSuccess: async (response) => {
      queryClient.setQueryData(debtKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: debtKeys.all });
    },
  });
}

export function useArchiveDebt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => debtService.archiveDebt(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: debtKeys.all });
    },
  });
}

export function usePayInstallment(
  debtId: string,
  options?: { getIdempotencyKey?: () => string },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ period, input }: { period: number; input?: PayInstallmentInput }) =>
      debtService.payInstallment(debtId, period, input, options?.getIdempotencyKey?.()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: debtKeys.detail(debtId) });
      await queryClient.invalidateQueries({ queryKey: debtKeys.lists() });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
      // Invalidate transactions so dashboard/transaction history updates
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useSettleEarly(
  debtId: string,
  options?: { getIdempotencyKey?: () => string },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input?: EarlySettlementInput) =>
      debtService.settleEarly(debtId, input, options?.getIdempotencyKey?.()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: debtKeys.detail(debtId) });
      await queryClient.invalidateQueries({ queryKey: debtKeys.lists() });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}
