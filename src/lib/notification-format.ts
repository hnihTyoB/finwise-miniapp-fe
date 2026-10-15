import { TranslationFunction } from "@/i18n";
import { addCalendarDays, formatBusinessDate, instantToBusinessDate } from "@/lib/business-time";
import { NotificationItem, NotificationType } from "@/types/notification";

interface NotificationFormatter {
  t: TranslationFunction;
  intlLocale: string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
}

interface NotificationContent {
  title: string;
  message: string;
}

const generatedTitlePrefixes: Partial<Record<NotificationType, string>> = {
  BUDGET_NEAR_LIMIT: "Budget nearing limit: ",
  BUDGET_EXCEEDED: "Budget exceeded: ",
  SAVING_GOAL_NEAR_TARGET: "Saving goal almost reached: ",
  SAVING_GOAL_ACHIEVED: "Saving goal achieved: ",
  SAVING_GOAL_DUE_SOON: "Saving goal deadline approaching: ",
};

function getTextData(notification: NotificationItem, key: string): string | undefined {
  const value = notification.data?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
}

function formatPercentage(notification: NotificationItem, formatter: NotificationFormatter): string {
  const rawValue = getTextData(notification, "usagePercentage")
    ?? getTextData(notification, "progressPercentage");
  const value = rawValue === undefined ? Number.NaN : Number(rawValue);
  return Number.isFinite(value)
    ? formatter.formatNumber(value, { maximumFractionDigits: 1 })
    : "—";
}

function extractGeneratedSourceName(notification: NotificationItem): string | undefined {
  const prefix = generatedTitlePrefixes[notification.type];
  if (!prefix || !notification.title.startsWith(prefix)) return undefined;
  const name = notification.title.slice(prefix.length).trim();
  return name || undefined;
}

function extractBusinessDate(message: string): string | undefined {
  return message.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
}

export function extractNotificationDueDate(notification: NotificationItem): string | undefined {
  // 1. Explicit dueDate in data
  if (typeof notification.data?.dueDate === "string" && notification.data.dueDate.trim()) {
    return notification.data.dueDate.trim();
  }

  // 2. dueDate query param in actionUrl
  const urlDueDate = notification.actionUrl?.match(/[?&]dueDate=([^&#]+)/)?.[1];
  if (urlDueDate) return urlDueDate;

  // 3. Business date directly in message (e.g. "vào ngày YYYY-MM-DD")
  const msgDate = extractBusinessDate(notification.message);
  if (msgDate) return msgDate;

  // 4. Compute from remindDaysBefore in actionUrl + notification trigger/creation time
  const remindDaysMatch = notification.actionUrl?.match(/[?&]remindDaysBefore=(\d+)/);
  if (remindDaysMatch && notification.type === "RECURRING_PAYMENT_DUE") {
    const days = parseInt(remindDaysMatch[1], 10);
    const baseDate = notification.data?.scheduledAt
      ? String(notification.data.scheduledAt)
      : notification.createdAt;
    if (baseDate) {
      const baseBusiness = instantToBusinessDate(baseDate);
      return addCalendarDays(baseBusiness, days);
    }
  }

  return undefined;
}

export function formatNotificationContent(
  notification: NotificationItem,
  formatter: NotificationFormatter,
): NotificationContent {
  const name = extractGeneratedSourceName(notification);
  const percentage = formatPercentage(notification, formatter);

  if (notification.type === "BUDGET_NEAR_LIMIT" && name) {
    return {
      title: formatter.t("notification.content.budgetNearTitle", { name }),
      message: formatter.t("notification.content.budgetMessage", { percentage }),
    };
  }

  if (notification.type === "BUDGET_EXCEEDED" && name) {
    return {
      title: formatter.t("notification.content.budgetExceededTitle", { name }),
      message: formatter.t("notification.content.budgetMessage", { percentage }),
    };
  }

  if (notification.type === "SAVING_GOAL_NEAR_TARGET" && name) {
    return {
      title: formatter.t("notification.content.goalNearTitle", { name }),
      message: formatter.t("notification.content.goalNearMessage", { percentage }),
    };
  }

  if (notification.type === "SAVING_GOAL_ACHIEVED" && name) {
    return {
      title: formatter.t("notification.content.goalAchievedTitle", { name }),
      message: formatter.t("notification.content.goalAchievedMessage"),
    };
  }

  if (notification.type === "SAVING_GOAL_DUE_SOON" && name) {
    const businessDate = extractBusinessDate(notification.message);
    if (businessDate) {
      const date = formatBusinessDate(businessDate, formatter.intlLocale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      return {
        title: formatter.t("notification.content.goalDueTitle", { name }),
        message: formatter.t("notification.content.goalDueMessage", { date }),
      };
    }
  }

  if (
    notification.type === "UNUSUAL_TRANSACTION"
    && notification.title === "Unusual transaction detected"
  ) {
    return {
      title: formatter.t("notification.content.unusualTitle"),
      message: formatter.t("notification.content.unusualMessage"),
    };
  }

  if (notification.type === "RECURRING_PAYMENT_DUE") {
    const dueDate = extractNotificationDueDate(notification);
    if (dueDate) {
      const formattedDueDate = formatBusinessDate(dueDate, formatter.intlLocale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const nameMatch = notification.title.match(/\((.+)\)/);
      const recurringName = nameMatch ? nameMatch[1] : undefined;
      return {
        title: notification.title,
        message: recurringName
          ? formatter.t("notification.content.recurringDueMessageWithName", { name: recurringName, date: formattedDueDate })
          : formatter.t("notification.content.recurringDueMessage", { date: formattedDueDate }),
      };
    }
  }

  if (
    (notification.type === "USER_REMINDER" || notification.type === "RECURRING_PAYMENT_DUE")
    && notification.message === "A scheduled reminder is due."
  ) {
    return {
      title: notification.title,
      message: formatter.t("notification.content.reminderFallback"),
    };
  }

  // User-authored reminders, legacy notifications, and future AI content stay verbatim.
  return { title: notification.title, message: notification.message };
}

