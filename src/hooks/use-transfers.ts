import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { transferService } from "@/services/transfer.service";
import { CreateTransferInput, TransferQuery } from "@/types/transfer";
import { reportKeys } from "@/hooks/use-reports";
import { transactionKeys } from "@/hooks/use-transactions";
import { walletKeys } from "@/hooks/use-wallets";

export const transferKeys = {
  all: ["transfers"] as const,
  lists: () => [...transferKeys.all, "list"] as const,
  list: (query: TransferQuery) => [...transferKeys.lists(), query] as const,
};

export function useTransfers(query: TransferQuery) {
  return useQuery({
    queryKey: transferKeys.list(query),
    queryFn: () => transferService.getTransfers(query),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

function useTransferMutation<TVariables>(
  mutationFn: (variables: TVariables) => ReturnType<typeof transferService.createTransfer>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transferKeys.all }),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
      ]);
    },
  });
}

export function useCreateTransfer(options?: { getIdempotencyKey?: () => string }) {
  return useTransferMutation((input: CreateTransferInput) => (
    transferService.createTransfer(input, options?.getIdempotencyKey?.())
  ));
}

export function useDeleteTransfer() {
  return useTransferMutation((id: string) => transferService.deleteTransfer(id));
}
