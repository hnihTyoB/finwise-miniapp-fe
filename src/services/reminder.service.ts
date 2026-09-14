import { apiClient } from "@/lib/api-client";
import {
  CreateReminderInput,
  ReminderDeleteResponse,
  ReminderListResponse,
  ReminderQuery,
  ReminderResponse,
  UpdateReminderInput,
} from "@/types/reminder";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) throw new Error(response.message || "Reminder request failed");
  return response;
}

export const reminderService = {
  async getReminders(query: ReminderQuery): Promise<ReminderListResponse> {
    const response = await apiClient.get<ReminderListResponse>("/reminders", { params: query });
    return ensureSuccess(response.data);
  },
  async create(input: CreateReminderInput): Promise<ReminderResponse> {
    const response = await apiClient.post<ReminderResponse>("/reminders", input);
    return ensureSuccess(response.data);
  },
  async update(id: string, input: UpdateReminderInput): Promise<ReminderResponse> {
    const response = await apiClient.put<ReminderResponse>(`/reminders/${id}`, input);
    return ensureSuccess(response.data);
  },
  async remove(id: string): Promise<ReminderDeleteResponse> {
    const response = await apiClient.delete<ReminderDeleteResponse>(`/reminders/${id}`);
    return ensureSuccess(response.data);
  },
};

