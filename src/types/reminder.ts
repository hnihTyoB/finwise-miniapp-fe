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

// ─── Daily Transaction Reminder ──────────────────────────────────────────────

export interface DailyTransactionReminder {
  id: string | null;
  isActive: boolean;
  time: string;          // HH:mm format, e.g. "20:00"
  title: string;
  message: string;
  nextTriggerAt: string | null;
  hasCreatedTransactionToday: boolean;
}

export interface UpdateDailyTransactionReminderInput {
  isActive: boolean;
  time?: string;         // HH:mm format
}

export interface DailyTransactionReminderResponse {
  success: boolean;
  message?: string;
  data: DailyTransactionReminder;
  errors?: unknown[] | null;
}


