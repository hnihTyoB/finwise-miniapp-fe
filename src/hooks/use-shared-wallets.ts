import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sharedWalletService } from "@/services/shared-wallet.service";
import {
  AcceptInvitationInput,
  CreateInvitationInput,
  UpdateMemberInput,
} from "@/types/shared-wallet";
import { walletKeys } from "./use-wallets";

export const sharedWalletKeys = {
  all: ["shared-wallets"] as const,
  invitations: (walletId: string) => [...sharedWalletKeys.all, walletId, "invitations"] as const,
  preview: (code: string) => [...sharedWalletKeys.all, "preview", code] as const,
  members: (walletId: string) => [...sharedWalletKeys.all, walletId, "members"] as const,
  analytics: (walletId: string, from?: string, to?: string) =>
    [...sharedWalletKeys.all, walletId, "analytics", from, to] as const,
};

export function useSharedWalletInvitations(walletId: string) {
  return useQuery({
    queryKey: sharedWalletKeys.invitations(walletId),
    queryFn: () => sharedWalletService.getInvitations(walletId),
    enabled: Boolean(walletId),
    staleTime: 30_000,
  });
}

export function useInvitationPreview(code: string, enabled = true) {
  return useQuery({
    queryKey: sharedWalletKeys.preview(code),
    queryFn: () => sharedWalletService.previewInvitation(code),
    enabled: Boolean(code && code.trim().length >= 4) && enabled,
    staleTime: 60_000,
    retry: false,
  });
}

export function useCreateInvitation(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input?: CreateInvitationInput) =>
      sharedWalletService.createInvitation(walletId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.invitations(walletId),
      });
    },
  });
}

export function useCancelInvitation(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      sharedWalletService.cancelInvitation(walletId, inviteId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.invitations(walletId),
      });
    },
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AcceptInvitationInput) =>
      sharedWalletService.acceptInvitation(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
      await queryClient.invalidateQueries({ queryKey: sharedWalletKeys.all });
    },
  });
}

export function useSharedWalletMembers(walletId: string) {
  return useQuery({
    queryKey: sharedWalletKeys.members(walletId),
    queryFn: () => sharedWalletService.getMembers(walletId),
    enabled: Boolean(walletId),
    staleTime: 30_000,
  });
}

export function useUpdateMember(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      memberId,
      input,
    }: {
      memberId: string;
      input: UpdateMemberInput;
    }) => sharedWalletService.updateMember(walletId, memberId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.members(walletId),
      });
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.analytics(walletId),
      });
      await queryClient.invalidateQueries({ queryKey: walletKeys.detail(walletId) });
    },
  });
}

export function useRemoveMember(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) =>
      sharedWalletService.removeMember(walletId, memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.members(walletId),
      });
      await queryClient.invalidateQueries({
        queryKey: sharedWalletKeys.analytics(walletId),
      });
      await queryClient.invalidateQueries({ queryKey: walletKeys.detail(walletId) });
    },
  });
}

export function useLeaveSharedWallet(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sharedWalletService.leaveWallet(walletId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useSharedWalletAnalytics(
  walletId: string,
  query?: { from?: string; to?: string },
) {
  return useQuery({
    queryKey: sharedWalletKeys.analytics(walletId, query?.from, query?.to),
    queryFn: () => sharedWalletService.getAnalytics(walletId, query),
    enabled: Boolean(walletId),
    staleTime: 60_000,
  });
}
