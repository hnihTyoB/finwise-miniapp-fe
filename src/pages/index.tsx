import React, { useMemo } from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import {
  AIAssistantIcon,
  AlertTriangleIcon,
  CameraIcon,
  ChevronRightIcon,
  ClockIcon,
  IconGradients,
  LightbulbIcon,
  ReportIcon,
  ShieldIcon,
} from "@/components/ui/icons";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { PERMISSIONS } from "@/common/constants";
import { SYSTEM_ROLES } from "@/common/constants/system-role.constant";
import { useI18n } from "@/i18n";
import { useBudgets } from "@/hooks/use-budgets";
import { useRecurringTransactions } from "@/hooks/use-recurring-transactions";
import { useDiscoveredSubscriptions } from "@/hooks/use-subscriptions";
import { useUnreadNotificationCount } from "@/hooks/use-notifications";
import { useSavings } from "@/hooks/use-savings";
import { todayInBusinessTime, addCalendarDays } from "@/lib/business-time";
import { GuestModeBanner } from "@/components/shared/GuestModeBanner";

function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const savedAccounts = useAccountStore((state) => state.savedAccounts);
  const { t } = useI18n();
  const showStyleGuide = user?.role.name !== SYSTEM_ROLES.USER;

  const today = todayInBusinessTime();

  // Budgets alert count: unarchived budgets with EXCEEDED or NEAR_LIMIT status (usage >= 80%)
  const budgetsQuery = useBudgets({
    includeArchived: false,
    sortBy: "startDate",
    order: "desc",
    page: 1,
    limit: 25,
  });

  const { budgetAlertCount, hasExceededBudget } = useMemo(() => {
    const list = budgetsQuery.data?.data || [];
    let count = 0;
    let exceeded = false;
    for (const b of list) {
      if (!b.isArchived) {
        const usagePct = parseFloat(b.usage?.usagePercentage || "0");
        const isExceeded = b.usage?.status === "EXCEEDED" || usagePct >= 100;
        const isNearLimit = b.usage?.status === "NEAR_LIMIT" || (usagePct >= 80 && !isExceeded);
        if (isExceeded) {
          count += 1;
          exceeded = true;
        } else if (isNearLimit) {
          count += 1;
        }
      }
    }
    return { budgetAlertCount: count, hasExceededBudget: exceeded };
  }, [budgetsQuery.data?.data]);

  // Recurring transactions alert count: schedules due soon / today + new discovered subscriptions
  const recurringQuery = useRecurringTransactions({
    isActive: true,
    page: 1,
    limit: 25,
  });
  const discoveryQuery = useDiscoveredSubscriptions();

  const { recurringAlertCount, hasDueTodayOrOverdue } = useMemo(() => {
    const schedules = recurringQuery.data?.data || [];
    let count = 0;
    let urgent = false;

    for (const s of schedules) {
      if (s.isActive && s.nextRunAt) {
        const alertUntil = addCalendarDays(today, s.remindDaysBefore ?? 2);
        if (s.nextRunAt <= alertUntil) {
          count += 1;
          if (s.nextRunAt <= today) {
            urgent = true;
          }
        }
      }
    }

    const discoveredItems = discoveryQuery.data?.data?.items || [];
    const unlinkedCount = discoveredItems.filter(
      (item) => !item.isLinkedToSchedule && !schedules.some((s) => s.description?.toLowerCase() === item.merchantName.toLowerCase()),
    ).length;

    count += unlinkedCount;

    return { recurringAlertCount: count, hasDueTodayOrOverdue: urgent };
  }, [recurringQuery.data?.data, discoveryQuery.data?.data?.items, today]);

  // Unread notifications count
  const unreadNotificationsQuery = useUnreadNotificationCount();
  const unreadCount = unreadNotificationsQuery.data?.data?.count || 0;

  // Savings due soon alert count
  const savingsQuery = useSavings({ page: 1, limit: 1 });
  const savingsDueSoonCount = savingsQuery.data?.summary?.dueSoonCount || 0;

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header title={t("home.header")} showBackIcon={false} />
      <IconGradients />
      <GuestModeBanner />

      <div className="flex flex-col items-center justify-start gap-3.5 pt-2 pb-5">
        {/* Logo/Avatar Area */}
        <div className="relative">
          <Avatar
            size="md"
            src={user?.avatarUrl || ""}
            positionX={user?.avatarPositionX}
            positionY={user?.avatarPositionY}
            className="border-clay-primary shadow-clay-hover !w-16 !h-16 sm:!w-20 sm:!h-20"
          />
          <div className="absolute -bottom-1 -right-1 bg-clay-primary text-clay-on-primary p-1.5 rounded-full shadow-clay-raised border border-clay-highlight">
            <AIAssistantIcon size={18} aria-hidden="true" />
          </div>
        </div>

        {/* Text Area */}
        <div className="text-center space-y-1 max-w-sm mx-auto">
          <h1 className="clay-title-h1 text-clay-primary text-xl sm:text-2xl">{t("home.greeting", { name: user?.fullName || t("common.user") })}</h1>
          <h2 className="font-baloo font-bold text-clay-text text-[12.5px] min-[390px]:text-sm sm:text-base tracking-tight text-balance">{t("home.subtitle")}</h2>
          <p className="clay-caption max-w-xs mx-auto text-xs sm:text-sm flex items-center justify-center gap-1 flex-wrap">
            <span>{t("home.account")}</span>
            <span className="font-semibold text-clay-primary">{user?.email}</span>
            {savedAccounts.length > 1 && (
              <button
                type="button"
                onClick={() => navigate("/profile")}
                aria-label={
                  t("auth.switcher.cardTitle") !== "auth.switcher.cardTitle"
                    ? t("auth.switcher.cardTitle")
                    : "Tài khoản trên thiết bị"
                }
                className="inline-flex items-center gap-1 min-h-[32px] px-2 py-0.5 rounded-full bg-clay-primary/15 text-clay-primary text-xs font-bold hover:bg-clay-primary/25 transition-[background-color] cursor-pointer touch-manipulation focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/50 select-none"
                title={
                  t("auth.switcher.cardTitle") !== "auth.switcher.cardTitle"
                    ? t("auth.switcher.cardTitle")
                    : "Tài khoản trên thiết bị"
                }
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span className="tabular-nums">{savedAccounts.length}</span>
              </button>
            )}
          </p>
        </div>
      </div>

      {/* Quick Action Hub (CRO: Primary Above-The-Fold CTAs) */}
      <div className="w-full max-w-sm mx-auto mb-4 p-3 rounded-clay-lg bg-clay-surface/90 border border-clay-highlight/60 shadow-clay-raised">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="font-baloo font-bold text-xs text-clay-text-muted uppercase tracking-wider">
            {t("home.quickActions") !== "home.quickActions" ? t("home.quickActions") : "Ghi chép nhanh"}
          </span>
          <span className="text-[11px] font-semibold text-clay-primary">3 giây 1-chạm</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {/* Quick Expense */}
          <button
            type="button"
            onClick={() => navigate("/transactions", { state: { action: "create", type: "EXPENSE" } })}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-clay-sm bg-clay-expense/15 border border-clay-expense/30 shadow-clay-raised hover:-translate-y-0.5 active:translate-y-0 active:shadow-clay-pressed transition-[transform,box-shadow] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-expense/60 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-clay-expense text-white flex items-center justify-center font-baloo text-lg font-bold shadow-sm">
              -
            </span>
            <span className="font-baloo font-bold text-xs text-clay-expense">
              {t("transaction.expense") !== "transaction.expense" ? t("transaction.expense") : "Chi tiêu"}
            </span>
          </button>

          {/* Quick Income */}
          <button
            type="button"
            onClick={() => navigate("/transactions", { state: { action: "create", type: "INCOME" } })}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-clay-sm bg-clay-income/15 border border-clay-income/30 shadow-clay-raised hover:-translate-y-0.5 active:translate-y-0 active:shadow-clay-pressed transition-[transform,box-shadow] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-income/60 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-clay-income text-white flex items-center justify-center font-baloo text-lg font-bold shadow-sm">
              +
            </span>
            <span className="font-baloo font-bold text-xs text-clay-income">
              {t("transaction.income") !== "transaction.income" ? t("transaction.income") : "Thu nhập"}
            </span>
          </button>

          {/* Quick OCR Scan */}
          <button
            type="button"
            onClick={() => navigate("/transactions", { state: { action: "scan" } })}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-clay-sm bg-clay-primary/15 border border-clay-primary/30 shadow-clay-raised hover:-translate-y-0.5 active:translate-y-0 active:shadow-clay-pressed transition-[transform,box-shadow] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/60 cursor-pointer relative"
          >
            <span className="w-8 h-8 rounded-full bg-clay-primary text-clay-on-primary flex items-center justify-center shadow-sm">
              <CameraIcon size={18} aria-hidden="true" />
            </span>
            <span className="font-baloo font-bold text-xs text-clay-primary">
              {t("transaction.scanReceipt") !== "transaction.scanReceipt" ? t("transaction.scanReceipt") : "Quét bill"}
            </span>
            <span className="absolute -top-1.5 -right-1 px-1.5 py-0.2 rounded-full bg-clay-primary text-[9px] font-extrabold text-white shadow-sm">
              AI
            </span>
          </button>
        </div>
      </div>

      {/* Navigation CTA */}
      <div className="w-full max-w-sm mx-auto flex flex-col gap-3 pb-12">
        <PermissionGate permission={PERMISSIONS.USER_READ}>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-primary/10 p-4 text-left shadow-clay-raised transition-[transform,box-shadow] duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/50 touch-manipulation"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-clay-sm bg-clay-primary p-2 text-clay-on-primary">
                <ShieldIcon size={24} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-baloo font-bold text-clay-text">{t('admin.controlCenter')}</span>
                <span className="block text-xs text-clay-text-muted">{t('admin.manageUsersAndRoles')}</span>
              </span>
            </span>
            <ChevronRightIcon aria-hidden="true" />
          </button>
        </PermissionGate>

        {/* Core AI & Query */}
        <PermissionGate permission={PERMISSIONS.AI_ASSISTANT_USE}>
          <Button variant="primary" fullWidth onClick={() => navigate("/ai-assistant")} className="gap-2">
            {t("home.aiAssistant")}
          </Button>
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.QUERY_EXECUTE}>
          <Button variant="secondary" fullWidth onClick={() => navigate("/query")} className="gap-2 bg-clay-info-soft">
            {t("home.smartQuery")}
          </Button>
        </PermissionGate>

        {/* Upgraded Advanced Intelligence Suite */}
        <PermissionGate
          permissions={[
            PERMISSIONS.FORECAST_READ,
            PERMISSIONS.SIMULATION_READ,
            PERMISSIONS.ANOMALY_READ,
          ]}
          mode="any"
        >
          <div className="pt-2 pb-1">
            <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
              {t("home.advancedFeatures")}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <PermissionGate permission={PERMISSIONS.FORECAST_READ}>
                <Button variant="secondary" onClick={() => navigate("/forecast")} className="text-xs py-2 px-1.5 flex flex-col items-center justify-center gap-1 h-auto text-center">
                  <span>{t("home.forecast")}</span>
                </Button>
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.SIMULATION_READ}>
                <Button variant="secondary" onClick={() => navigate("/simulations")} className="text-xs py-2 px-1.5 flex flex-col items-center justify-center gap-1 h-auto text-center">
                  <span>{t("home.simulations")}</span>
                </Button>
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.ANOMALY_READ}>
                <Button variant="secondary" onClick={() => navigate("/anomalies")} className="text-xs py-2 px-1.5 flex flex-col items-center justify-center gap-1 h-auto text-center">
                  <span>{t("home.anomalies")}</span>
                </Button>
              </PermissionGate>
            </div>
          </div>
        </PermissionGate>

        {/* Core Financial Modules */}
        <div className="pt-1 pb-1">
          <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
            {t("home.coreModules")}
          </h3>
          <div className="flex flex-col gap-2">
            <PermissionGate permission={PERMISSIONS.REPORT_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/reports")}>
                {t("home.reports")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.WALLET_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/wallets")} className="gap-2">
                {t("home.wallets")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.TRANSACTION_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/transactions")}>
                {t("home.transactions")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.RECURRING_TRANSACTION_READ}>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate("/recurring-transactions")}
                className="relative gap-2"
              >
                <span>{t("home.recurringTransactions")}</span>
                {recurringAlertCount > 0 && (
                  <span
                    className={`absolute right-4 top-1/2 -translate-y-1/2 flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-clay-raised ${
                      hasDueTodayOrOverdue
                        ? "bg-clay-expense text-white animate-pulse motion-reduce:animate-none"
                        : "bg-clay-warning text-clay-text"
                    }`}
                  >
                    {recurringAlertCount > 99 ? "99+" : recurringAlertCount}
                  </span>
                )}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.TRANSFER_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/transfers")}>
                {t("home.transfers")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.BUDGET_READ}>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate("/budgets")}
                className="relative gap-2"
              >
                <span>{t("home.budgets")}</span>
                {budgetAlertCount > 0 && (
                  <span
                    className={`absolute right-4 top-1/2 -translate-y-1/2 flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-clay-raised ${
                      hasExceededBudget
                        ? "bg-clay-expense text-white animate-pulse motion-reduce:animate-none"
                        : "bg-clay-warning text-clay-text"
                    }`}
                  >
                    {budgetAlertCount > 99 ? "99+" : budgetAlertCount}
                  </span>
                )}
              </Button>
            </PermissionGate>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/savings")}
              className="relative gap-2"
            >
              <span>{t("home.savings")}</span>
              {savingsDueSoonCount > 0 && (
                <span
                  className="absolute right-4 top-1/2 -translate-y-1/2 flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-clay-raised bg-clay-warning text-clay-text animate-pulse motion-reduce:animate-none"
                >
                  {savingsDueSoonCount > 99 ? "99+" : savingsDueSoonCount}
                </span>
              )}
            </Button>
            <PermissionGate permission={PERMISSIONS.SAVING_GOAL_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/saving-goals")}>
                {t("home.savingGoals")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.DEBT_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/debts")} className="gap-2">
                {t("home.debts")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.CATEGORY_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/categories")}>
                {t("home.categories")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.STATEMENT_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/statements")}>
                {t("home.statements")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.NOTIFICATION_READ}>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate("/notifications")}
                className="relative gap-2"
              >
                <span>{t("home.notifications")}</span>
                {unreadCount > 0 && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-clay-primary px-1.5 font-nunito text-xs font-extrabold tabular-nums text-clay-on-primary shadow-clay-raised">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Button>
            </PermissionGate>
            <Button variant="secondary" fullWidth onClick={() => navigate("/data-management")}>
              {t("dataManagement.header")}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => navigate("/profile")}>
              {t("home.profile")}
            </Button>
            {showStyleGuide && (
              <Button variant="secondary" fullWidth onClick={() => navigate("/style-guide")}>
                {t("home.styleGuide")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}

export default HomePage;
