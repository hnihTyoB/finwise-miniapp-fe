import { PaginationMeta } from "./wallet";

export type NotificationType =
  | "BUDGET_NEAR_LIMIT"
  | "BUDGET_EXCEEDED"
  | "SAVING_GOAL_NEAR_TARGET"
  | "SAVING_GOAL_ACHIEVED"
  | "SAVING_GOAL_DUE_SOON"
  | "RECURRING_PAYMENT_DUE"
  | "UNUSUAL_TRANSACTION"
  | "USER_REMINDER"
  | "DEBT_PAYMENT_DUE"
  | "SYSTEM";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
export type NotificationChannel = "IN_APP" | "EMAIL" | "ZALO" | "PUSH";
export type NotificationSourceType = "BUDGET" | "SAVING_GOAL" | "TRANSACTION" | "REMINDER" | "DEBT" | "SYSTEM";
export type NotificationDeliveryStatus = "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "SKIPPED";

export interface NotificationDelivery {
  channel: NotificationChannel;
  status: NotificationDeliveryStatus;
  attemptCount: number;
  sentAt: string | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  channels: NotificationChannel[];
  data: Record<string, unknown> | null;
  actionUrl: string | null;
  sourceType: NotificationSourceType | null;
  sourceId: string | null;
  readAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  deliveries: NotificationDelivery[];
}

export interface NotificationQuery {
  type?: NotificationType;
  priority?: NotificationPriority;
  isRead?: boolean;
  page: number;
  limit: number;
}

export interface NotificationSetting {
  channels: NotificationChannel[];
  /** chat_id của Zalo Bot. null nếu chưa liên kết. */
  zaloBotChatId: string | null;
  budgetAlertsEnabled: boolean;
  savingGoalAlertsEnabled: boolean;
  reminderAlertsEnabled: boolean;
  unusualTxnAlertsEnabled: boolean;
}

export type UpdateNotificationSettingInput = Partial<NotificationSetting>;

export interface NotificationListResponse {
  success: boolean;
  message?: string;
  data: NotificationItem[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface NotificationResponse {
  success: boolean;
  message?: string;
  data: NotificationItem;
  errors?: unknown[] | null;
}

export interface NotificationSettingResponse {
  success: boolean;
  message?: string;
  data: NotificationSetting;
  errors?: unknown[] | null;
}

export interface NotificationCountResponse {
  success: boolean;
  message?: string;
  data: { count: number };
  errors?: unknown[] | null;
}

export interface NotificationDeleteResponse {
  success: boolean;
  message?: string;
  data: { id: string };
  errors?: unknown[] | null;
}
