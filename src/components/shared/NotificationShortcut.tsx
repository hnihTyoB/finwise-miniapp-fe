import React from "react";
import { useNavigate } from "zmp-ui";
import { NotificationIcon } from "@/components/ui/icons";
import { useUnreadNotificationCount } from "@/hooks/use-notifications";
import { useI18n } from "@/i18n";
import { useAuthStore } from "@/stores/auth-store";

export const NotificationShortcut: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const countQuery = useUnreadNotificationCount(isInitialized && isAuthenticated);
  const count = countQuery.data?.data.count || 0;

  if (!isInitialized || !isAuthenticated) return null;

  return (
    <button type="button" aria-label={count > 0 ? t("notification.badgeLabel", { count }) : t("notification.open")} title={t("notification.open")} onClick={() => navigate("/notifications")} className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-clay-border bg-clay-surface text-clay-text shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed focus:outline-none focus:ring-2 focus:ring-clay-primary/35">
      <NotificationIcon size={20} />
      {count > 0 && <span className="absolute -right-1.5 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-clay-bg bg-clay-expense px-1 font-nunito text-[10px] font-extrabold leading-none text-clay-on-primary">{count > 99 ? "99+" : count}</span>}
    </button>
  );
};

