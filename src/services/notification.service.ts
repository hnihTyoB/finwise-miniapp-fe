import { apiClient } from "@/lib/api-client";
import {
  NotificationCountResponse,
  NotificationDeleteResponse,
  NotificationListResponse,
  NotificationQuery,
  NotificationResponse,
  NotificationSettingResponse,
  UpdateNotificationSettingInput,
} from "@/types/notification";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) throw new Error(response.message || "Notification request failed");
  return response;
}

export const notificationService = {
  async getNotifications(query: NotificationQuery): Promise<NotificationListResponse> {
    const response = await apiClient.get<NotificationListResponse>("/notifications", { params: query });
    return ensureSuccess(response.data);
  },
  async getUnreadCount(): Promise<NotificationCountResponse> {
    const response = await apiClient.get<NotificationCountResponse>("/notifications/unread-count");
    return ensureSuccess(response.data);
  },
  async markRead(id: string): Promise<NotificationResponse> {
    const response = await apiClient.patch<NotificationResponse>(`/notifications/${id}/read`);
    return ensureSuccess(response.data);
  },
  async markAllRead(): Promise<NotificationCountResponse> {
    const response = await apiClient.patch<NotificationCountResponse>("/notifications/read-all");
    return ensureSuccess(response.data);
  },
  async remove(id: string): Promise<NotificationDeleteResponse> {
    const response = await apiClient.delete<NotificationDeleteResponse>(`/notifications/${id}`);
    return ensureSuccess(response.data);
  },
  async getSetting(): Promise<NotificationSettingResponse> {
    const response = await apiClient.get<NotificationSettingResponse>("/notifications/settings");
    return ensureSuccess(response.data);
  },
  async updateSetting(input: UpdateNotificationSettingInput): Promise<NotificationSettingResponse> {
    const response = await apiClient.put<NotificationSettingResponse>("/notifications/settings", input);
    return ensureSuccess(response.data);
  },
};

