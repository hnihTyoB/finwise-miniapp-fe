import { apiClient } from '@/lib/api-client';
import { ApiResponse } from '@/types/auth';

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'PUSH' | 'ZALO';
export type NotificationDeliveryStatus = 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'SKIPPED';
export type NotificationType =
  | 'BUDGET_NEAR_LIMIT'
  | 'BUDGET_EXCEEDED'
  | 'SAVING_GOAL_NEAR_TARGET'
  | 'SAVING_GOAL_ACHIEVED'
  | 'SAVING_GOAL_DUE_SOON'
  | 'RECURRING_PAYMENT_DUE'
  | 'UNUSUAL_TRANSACTION'
  | 'USER_REMINDER'
  | 'DEBT_PAYMENT_DUE'
  | 'SYSTEM';

export interface NotificationOverviewStats {
  totalNotifications: number;
  totalSent: number;
  totalPending: number;
  totalFailed: number;
  totalSkipped: number;
  totalRead: number;
  totalUnread: number;
  deliverySuccessRate: number;
  deliveryFailureRate: number;
  channelBreakdown: Array<{
    channel: NotificationChannel;
    total: number;
    sent: number;
    failed: number;
    pending: number;
    skipped: number;
  }>;
  typeBreakdown: Array<{
    type: NotificationType;
    count: number;
  }>;
}

export interface AdminDeliveryItem {
  id: string;
  notificationId: string;
  channel: NotificationChannel;
  status: NotificationDeliveryStatus;
  attemptCount: number;
  nextAttemptAt: string;
  sentAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  notification: {
    id: string;
    type: NotificationType;
    priority: string;
    title: string;
    message: string;
    createdAt: string;
  };
  user: {
    id: string;
    email: string | null;
    fullName: string | null;
  };
}

export interface AdminDeliveryQueryParams {
  channel?: NotificationChannel;
  status?: NotificationDeliveryStatus;
  type?: NotificationType;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface AdminTemplateItem {
  id: string;
  type: NotificationType;
  channel: NotificationChannel;
  language: string;
  titleTemplate: string;
  bodyTemplate: string;
  variables: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationChannelConfig {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  zaloEnabled: boolean;
  pushEnabled: boolean;
}

export const adminNotificationService = {
  async getOverview(params?: { dateFrom?: string; dateTo?: string }): Promise<ApiResponse<NotificationOverviewStats>> {
    const response = await apiClient.get('/admin/notifications/overview', { params });
    return response.data;
  },

  async getDeliveries(
    params?: AdminDeliveryQueryParams,
  ): Promise<ApiResponse<AdminDeliveryItem[]> & { meta: { total: number; page: number; limit: number; totalPages: number } }> {
    const response = await apiClient.get('/admin/notifications/deliveries', { params });
    return response.data;
  },

  async retryDelivery(id: string): Promise<ApiResponse<AdminDeliveryItem>> {
    const response = await apiClient.post(`/admin/notifications/deliveries/${id}/retry`);
    return response.data;
  },

  async getTemplates(params?: {
    type?: NotificationType;
    channel?: NotificationChannel;
    language?: string;
    isActive?: boolean;
  }): Promise<ApiResponse<AdminTemplateItem[]>> {
    const response = await apiClient.get('/admin/notifications/templates', { params });
    return response.data;
  },

  async updateTemplate(
    id: string,
    data: { titleTemplate?: string; bodyTemplate?: string; isActive?: boolean },
  ): Promise<ApiResponse<AdminTemplateItem>> {
    const response = await apiClient.put(`/admin/notifications/templates/${id}`, data);
    return response.data;
  },

  async getChannelConfig(): Promise<ApiResponse<NotificationChannelConfig>> {
    const response = await apiClient.get('/admin/notifications/channels');
    return response.data;
  },

  async updateChannelConfig(data: Partial<NotificationChannelConfig>): Promise<ApiResponse<NotificationChannelConfig>> {
    const response = await apiClient.put('/admin/notifications/channels', data);
    return response.data;
  },
};
