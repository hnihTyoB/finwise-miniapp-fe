import { PaginationMeta } from "./wallet";

export type ReminderType = "GENERAL" | "RECURRING_PAYMENT";
export type ReminderFrequency = "ONCE" | "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface Reminder {
  id: string;
  type: ReminderType;
  title: string;
  message: string | null;
  remindAt: string;
  frequency: ReminderFrequency;
  repeatInterval: number;
  endAt: string | null;
  nextTriggerAt: string | null;
  lastTriggeredAt: string | null;
  actionUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderQuery {
  type?: ReminderType;
  isActive?: boolean;
  dueFrom?: string;
  dueTo?: string;
  page: number;
  limit: number;
}

export interface CreateReminderInput {
  type: ReminderType;
  title: string;
  message?: string | null;
  remindAt: string;
  frequency: ReminderFrequency;
  repeatInterval: number;
  endAt?: string | null;
  actionUrl?: string | null;
  isActive: boolean;
}

export type UpdateReminderInput = Partial<CreateReminderInput>;

export interface ReminderListResponse {
  success: boolean;
  message?: string;
  data: Reminder[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface ReminderResponse {
  success: boolean;
  message?: string;
  data: Reminder;
  errors?: unknown[] | null;
}

export interface ReminderDeleteResponse {
  success: boolean;
  message?: string;
  data: { id: string };
  errors?: unknown[] | null;
}

