import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { walletService } from "@/services/wallet.service";
import { UpdateWalletInput, WalletInput, WalletQuery, WalletSearchQuery } from "@/types/wallet";

export const walletKeys = {
  all: ["wallets"] as const,
  lists: () => [...walletKeys.all, "list"] as const,
  list: (query: WalletQuery) => [...walletKeys.lists(), query] as const,
  details: () => [...walletKeys.all, "detail"] as const,
  detail: (id: string) => [...walletKeys.details(), id] as const,
};

export function useWallets(query: WalletQuery) {
  return useQuery({
    queryKey: walletKeys.list(query),
    queryFn: () => walletService.getWallets(query),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useWalletSearch(query: WalletSearchQuery, enabled: boolean) {
  return useQuery({
    queryKey: [...walletKeys.lists(), "search", query],
    queryFn: () => walletService.getAllWallets(query),
    enabled,
    staleTime: 60_000,
  });
}

export function useWallet(id: string) {
  return useQuery({
    queryKey: walletKeys.detail(id),
    queryFn: () => walletService.getWallet(id),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function useCreateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: WalletInput) => walletService.createWallet(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useUpdateWallet(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWalletInput) => walletService.updateWallet(id, input),
    onSuccess: async (response) => {
      queryClient.setQueryData(walletKeys.detail(id), response);
      await queryClient.invalidateQueries({ queryKey: walletKeys.lists() });
    },
  });
}

function useWalletAction(action: (id: string) => ReturnType<typeof walletService.setDefault>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async (response) => {
      queryClient.setQueryData(walletKeys.detail(response.data.id), response);
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useSetDefaultWallet() {
  return useWalletAction(walletService.setDefault);
}

export function useArchiveWallet() {
  return useWalletAction(walletService.archiveWallet);
}

export function useRestoreWallet() {
  return useWalletAction(walletService.restoreWallet);
}
