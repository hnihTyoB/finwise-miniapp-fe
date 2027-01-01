import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { savingsService } from "@/services/savings.service";
import {
  CreateTermDepositInput,
  SettleTermDepositInput,
  UpdateTermDepositInput,
} from "@/types/savings";
import { walletKeys } from "./use-wallets";

export const savingsKeys = {
  all: ["savings"] as const,
  lists: () => [...savingsKeys.all, "list"] as const,
  list: (params?: Record<string, unknown>) => [...savingsKeys.lists(), params] as const,
  details: () => [...savingsKeys.all, "detail"] as const,
  detail: (id: string) => [...savingsKeys.details(), id] as const,
  preview: (input: unknown) => [...savingsKeys.all, "preview", input] as const,
  earlyWithdrawal: (id: string, date?: string) => [...savingsKeys.all, "earlyWithdrawal", id, date] as const,
};

export function useSavings(
  params?: {
    status?: string;
    search?: string;
    sortBy?: string;
    order?: string;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: savingsKeys.list(params),
    queryFn: () => savingsService.getSavings(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useSavingDetail(id: string) {
  return useQuery({
    queryKey: savingsKeys.detail(id),
    queryFn: () => savingsService.getSaving(id),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useSavingsPreview(
  input: {
    principalAmount: string;
    interestRate: string;
    termMonths: number;
    startDate?: string;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: savingsKeys.preview(input),
    queryFn: () => savingsService.previewSaving(input),
    enabled:
      enabled &&
      Number(input.principalAmount) > 0 &&
      Number(input.interestRate) > 0 &&
      input.termMonths > 0,
    staleTime: 60_000,
  });
}

export function useEarlyWithdrawalPreview(id: string, date?: string, enabled = true) {
  return useQuery({
    queryKey: savingsKeys.earlyWithdrawal(id, date),
    queryFn: () => savingsService.previewEarlyWithdrawal(id, date),
    enabled: enabled && Boolean(id),
    staleTime: 30_000,
  });
}

export function useCreateSaving(options?: { getIdempotencyKey?: () => string }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTermDepositInput) =>
      savingsService.createSaving(input, options?.getIdempotencyKey?.()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: savingsKeys.all });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useUpdateSaving(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTermDepositInput) => savingsService.updateSaving(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: savingsKeys.all });
      await queryClient.invalidateQueries({ queryKey: savingsKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useSettleSaving(
  id: string,
  options?: { getIdempotencyKey?: () => string },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SettleTermDepositInput) =>
      savingsService.settleSaving(id, input, options?.getIdempotencyKey?.()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: savingsKeys.all });
      await queryClient.invalidateQueries({ queryKey: savingsKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}
