import React from "react";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { NotificationIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { formatNotificationContent } from "@/lib/notification-format";
import { NotificationItem, NotificationPriority, NotificationType } from "@/types/notification";

interface NotificationCardProps {
  notification: NotificationItem;
  isProcessing: boolean;
  onOpen: () => void;
  onMarkRead: () => void;
  onDelete: () => void;
}

const priorityBadge: Record<NotificationPriority, BadgeType> = {
  LOW: "info",
  NORMAL: "primary",
  HIGH: "warning",
  CRITICAL: "expense",
};

const typeSurface: Record<NotificationType, string> = {
  BUDGET_NEAR_LIMIT: "bg-clay-warning/20",
  BUDGET_EXCEEDED: "bg-clay-expense/20",
  SAVING_GOAL_NEAR_TARGET: "bg-clay-income/20",
  SAVING_GOAL_ACHIEVED: "bg-clay-income/25",
  SAVING_GOAL_DUE_SOON: "bg-clay-warning/20",
  RECURRING_PAYMENT_DUE: "bg-clay-info/20",
  UNUSUAL_TRANSACTION: "bg-clay-expense/20",
  USER_REMINDER: "bg-clay-primary/20",
  DEBT_PAYMENT_DUE: "bg-clay-warning/20",
  SYSTEM: "bg-clay-info/20",
};

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  isProcessing,
  onOpen,
  onMarkRead,
  onDelete,
}) => {
  const { t, intlLocale, formatDate, formatNumber } = useI18n();
  const content = formatNotificationContent(notification, { t, intlLocale, formatNumber });

  return <article
    className={`relative rounded-clay-lg border p-4 shadow-clay-raised transition-all duration-200 ease-in-out ${notification.readAt ? "border-clay-highlight/40 bg-clay-surface" : "border-clay-primary/35 bg-clay-surface"}`}
  >
    {!notification.readAt && (
      <span className="absolute right-4 top-4 h-3 w-3 rounded-full bg-clay-primary shadow-clay-raised" aria-label={t("notification.unread")} />
    )}
    <div className="flex items-start gap-3 pr-5">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-clay-sm shadow-clay-pressed ${typeSurface[notification.type]}`}>
        <NotificationIcon size={24} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge type={priorityBadge[notification.priority]}>{t(`notification.priority.${notification.priority}`)}</Badge>
          <span className="clay-caption">{t(`notification.type.${notification.type}`)}</span>
        </div>
        <h3 className="mt-2 font-baloo text-lg font-bold leading-tight text-clay-text">{content.title}</h3>
        <p className="mt-1 whitespace-pre-wrap font-nunito text-sm leading-relaxed text-clay-text-muted">{content.message}</p>
        <time className="clay-caption mt-2 block" dateTime={notification.createdAt}>
          {formatDate(notification.createdAt, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </time>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-clay-text-muted/10 pt-3">
      {!notification.readAt && (
        <button type="button" disabled={isProcessing} onClick={onMarkRead} className="rounded-full px-3 py-1.5 font-nunito text-xs font-bold text-clay-primary transition-all duration-200 ease-in-out hover:bg-clay-primary/10 disabled:opacity-50">
          {t("notification.markRead")}
        </button>
      )}
      {notification.actionUrl && (
        <button type="button" disabled={isProcessing} onClick={onOpen} className="rounded-full bg-clay-primary px-3 py-1.5 font-nunito text-xs font-bold text-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed disabled:opacity-50">
          {t("notification.viewDetail")}
        </button>
      )}
      <button type="button" disabled={isProcessing} onClick={onDelete} className="rounded-full px-3 py-1.5 font-nunito text-xs font-bold text-clay-expense transition-all duration-200 ease-in-out hover:bg-clay-expense/10 disabled:opacity-50" aria-label={t("notification.deleteAria", { title: notification.title })}>
        {t("common.delete")}
      </button>
    </div>
  </article>;
};
