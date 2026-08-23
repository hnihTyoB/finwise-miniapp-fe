import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminNotificationService,
  AdminDeliveryQueryParams,
  NotificationChannel,
  NotificationChannelConfig,
  NotificationType,
} from '@/services/admin-notification.service';

export const ADMIN_NOTIFICATION_KEYS = {
  all: ['admin-notifications'] as const,
  overview: (params?: { dateFrom?: string; dateTo?: string }) =>
    ['admin-notifications', 'overview', params] as const,
  deliveries: (params?: AdminDeliveryQueryParams) =>
    ['admin-notifications', 'deliveries', params] as const,
  templates: (params?: { type?: NotificationType; channel?: NotificationChannel; language?: string; isActive?: boolean }) =>
    ['admin-notifications', 'templates', params] as const,
  channels: ['admin-notifications', 'channels'] as const,
};


export function useNotificationOverview(params?: { dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ADMIN_NOTIFICATION_KEYS.overview(params),
    queryFn: () => adminNotificationService.getOverview(params),
  });
}

export function useNotificationDeliveries(params?: AdminDeliveryQueryParams) {
  return useQuery({
    queryKey: ADMIN_NOTIFICATION_KEYS.deliveries(params),
    queryFn: () => adminNotificationService.getDeliveries(params),
  });
}

export function useNotificationTemplates(params?: {
  type?: NotificationType;
  channel?: NotificationChannel;
  language?: string;
  isActive?: boolean;
}) {
  return useQuery({
    queryKey: ADMIN_NOTIFICATION_KEYS.templates(params),
    queryFn: () => adminNotificationService.getTemplates(params),
  });
}

export function useNotificationChannels() {
  return useQuery({
    queryKey: ADMIN_NOTIFICATION_KEYS.channels,
    queryFn: () => adminNotificationService.getChannelConfig(),
  });
}

export function useRetryNotificationDelivery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (deliveryId: string) => adminNotificationService.retryDelivery(deliveryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_NOTIFICATION_KEYS.all });
    },
  });
}

export function useUpdateNotificationTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { titleTemplate?: string; bodyTemplate?: string; isActive?: boolean };
    }) => adminNotificationService.updateTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_NOTIFICATION_KEYS.templates() });
    },
  });
}

export function useUpdateNotificationChannels() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<NotificationChannelConfig>) =>
      adminNotificationService.updateChannelConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_NOTIFICATION_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-system-config'] });
    },
  });
}

