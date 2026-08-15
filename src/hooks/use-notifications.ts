import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notification.service";
import { NotificationQuery, UpdateNotificationSettingInput } from "@/types/notification";

export const notificationKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  list: (query: NotificationQuery) => [...notificationKeys.lists(), query] as const,
  unread: () => [...notificationKeys.all, "unread-count"] as const,
  setting: () => [...notificationKeys.all, "setting"] as const,
};

export function useNotifications(query: NotificationQuery, enabled = true) {
  return useQuery({
    queryKey: notificationKeys.list(query),
    queryFn: () => notificationService.getNotifications(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: enabled ? 30_000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.unread(),
    queryFn: notificationService.getUnreadCount,
    enabled,
    staleTime: 10_000,
    refetchInterval: enabled ? 30_000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useNotificationSetting(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.setting(),
    queryFn: notificationService.getSetting,
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
}

function useNotificationAction(action: (id: string) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkNotificationRead() {
  return useNotificationAction(notificationService.markRead);
}

export function useDeleteNotification() {
  return useNotificationAction(notificationService.remove);
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useUpdateNotificationSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateNotificationSettingInput) => notificationService.updateSetting(input),
    onSuccess: async (response) => {
      queryClient.setQueryData(notificationKeys.setting(), response);
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}
