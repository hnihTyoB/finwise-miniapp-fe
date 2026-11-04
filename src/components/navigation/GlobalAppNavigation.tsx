import React, { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "zmp-ui";
import { Avatar } from "@/components/ui/Avatar";
import {
  AIAssistantIcon,
  AlertTriangleIcon,
  BudgetIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  DebtIcon,
  DocumentIcon,
  FoodIcon,
  LightbulbIcon,
  MenuIcon,
  NotificationIcon,
  PiggyBankIcon,
  ReportIcon,
  SavingGoalIcon,
  ServerIcon,
  ShieldIcon,
  SparklesIcon,
  TransactionIcon,
  TransferIcon,
  TrendingUpIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
  ZapIcon,
} from "@/components/ui/icons";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { PERMISSIONS } from "@/common/constants";
import { SYSTEM_ROLES } from "@/common/constants/system-role.constant";
import { useI18n } from "@/i18n";
import { useAuthStore } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import { useSidebarStore } from "@/stores/sidebar-store";
import { useBudgets } from "@/hooks/use-budgets";
import { useRecurringTransactions } from "@/hooks/use-recurring-transactions";
import { useDiscoveredSubscriptions } from "@/hooks/use-subscriptions";
import { useUnreadNotificationCount } from "@/hooks/use-notifications";
import { useSavings } from "@/hooks/use-savings";
import { usePermission } from "@/hooks/use-permission";
import { todayInBusinessTime, addCalendarDays } from "@/lib/business-time";

interface DrawerItemProps {
  icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  label: string;
  onClick: () => void;
  badge?: React.ReactNode;
  tone?: "default" | "primary" | "info";
}

const DrawerItem: React.FC<DrawerItemProps> = ({
  icon: IconComponent,
  label,
  onClick,
  badge,
  tone = "default",
}) => {
  const iconTone =
    tone === "primary"
      ? "bg-clay-primary text-white"
      : tone === "info"
        ? "bg-clay-info text-white"
        : "bg-clay-surface text-clay-primary";

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-clay-sm p-2.5 bg-clay-surface/70 border border-clay-highlight/40 shadow-clay-raised hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed transition-[transform,box-shadow,background-color] duration-200 text-left touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/50 group cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-clay-sm shadow-clay-pressed transition-transform duration-200 group-hover:scale-105 ${iconTone}`}
        >
          <IconComponent size={18} aria-hidden="true" />
        </span>
        <span className="font-baloo font-bold text-xs text-clay-text truncate">
          {label}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {badge}
        <ChevronRightIcon
          size={14}
          className="text-clay-text-muted transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </button>
  );
};

export const GlobalAppNavigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isGuest } = useAuthStore();
  const savedAccounts = useAccountStore((state) => state.savedAccounts);
  const { isOpen, close, toggle } = useSidebarStore();
  const { t } = useI18n();

  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  const isAuthRoute = ["/login", "/register", "/forgot-password", "/reset-password"].includes(
    location.pathname
  );
  const showAppNav = (isAuthenticated || isGuest) && !isAuthRoute;

  const showStyleGuide = user?.role.name !== SYSTEM_ROLES.USER;
  const today = todayInBusinessTime();

  // Focus management: when drawer opens, move focus to close button
  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus();
    }
  }, [isOpen]);

  const handleClose = () => {
    close();
    menuButtonRef.current?.focus();
  };

  // Toggle body class to hide the default back button on pages and show Hamburger menu
  useEffect(() => {
    if (showAppNav) {
      document.body.classList.add("app-authenticated");
    } else {
      document.body.classList.remove("app-authenticated");
    }
    return () => {
      document.body.classList.remove("app-authenticated");
    };
  }, [showAppNav]);

  // Close drawer on route change
  useEffect(() => {
    close();
  }, [location.pathname, close]);

  // Escape key listener & body scroll lock when drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, close]);

  // Permissions for sidebar badge visibility and query gating
  const { hasPermission } = usePermission();
  const canReadRecurring = hasPermission(PERMISSIONS.RECURRING_TRANSACTION_READ);
  const canReadBudgets = hasPermission(PERMISSIONS.BUDGET_READ);
  const canReadNotifications = hasPermission(PERMISSIONS.NOTIFICATION_READ);

  // Budgets alert count (only enabled when nav is visible and permission granted)
  const budgetsQuery = useBudgets(
    {
      includeArchived: false,
      sortBy: "startDate",
      order: "desc",
      page: 1,
      limit: 25,
    },
    showAppNav && canReadBudgets
  );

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

  // Recurring transactions alert count (only enabled when nav is visible and permission granted)
  const recurringQuery = useRecurringTransactions(
    {
      isActive: true,
      page: 1,
      limit: 25,
    },
    showAppNav && canReadRecurring
  );
  const discoveryQuery = useDiscoveredSubscriptions(showAppNav && canReadRecurring);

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
      (item) => !item.isLinkedToSchedule && !schedules.some((s) => s.description?.toLowerCase() === item.merchantName.toLowerCase())
    ).length;

    count += unlinkedCount;

    return { recurringAlertCount: count, hasDueTodayOrOverdue: urgent };
  }, [recurringQuery.data?.data, discoveryQuery.data?.data?.items, today]);

  // Unread notifications count (only enabled when nav is visible and permission granted)
  const unreadNotificationsQuery = useUnreadNotificationCount(showAppNav && canReadNotifications);
  const unreadCount = unreadNotificationsQuery.data?.data?.count || 0;

  // Savings due soon alert count (only enabled when nav is visible)
  const savingsQuery = useSavings({ page: 1, limit: 1 }, showAppNav);
  const savingsDueSoonCount = savingsQuery.data?.summary?.dueSoonCount || 0;

  // Sum of all notification/alert badges across sidebar tabs
  const totalSidebarBadgeCount = useMemo(() => {
    let sum = 0;
    if (canReadRecurring) sum += recurringAlertCount;
    if (canReadBudgets) sum += budgetAlertCount;
    sum += savingsDueSoonCount;
    if (canReadNotifications) sum += unreadCount;
    return sum;
  }, [
    canReadRecurring,
    recurringAlertCount,
    canReadBudgets,
    budgetAlertCount,
    savingsDueSoonCount,
    canReadNotifications,
    unreadCount,
  ]);

  const hasUrgentAlert = useMemo(() => {
    return (
      (canReadRecurring && hasDueTodayOrOverdue) ||
      (canReadBudgets && hasExceededBudget) ||
      savingsDueSoonCount > 0
    );
  }, [canReadRecurring, hasDueTodayOrOverdue, canReadBudgets, hasExceededBudget, savingsDueSoonCount]);

  const handleNavigate = (path: string, state?: Record<string, unknown>) => {
    close();
    navigate(path, state ? { state } : undefined);
  };

  if (!showAppNav) {
    return null;
  }

  return (
    <>
      {/* =========================================================================
          Global Hamburger Menu Button (☰) placed at the Header Bar
          ========================================================================= */}
      <div className="finwise-header-nav fixed z-[1001] flex items-center">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={toggle}
          aria-label={
            totalSidebarBadgeCount > 0
              ? `${t("home.openMenu") || "Menu điều hướng"} (${totalSidebarBadgeCount} thông báo)`
              : t("home.openMenu") || "Menu điều hướng"
          }
          title={
            totalSidebarBadgeCount > 0
              ? `${t("home.openMenu") || "Menu điều hướng"} (${totalSidebarBadgeCount})`
              : t("home.openMenu") || "Menu điều hướng"
          }
          className="relative flex items-center justify-center w-9 h-9 rounded-clay-sm bg-clay-surface/85 border border-clay-highlight/50 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed text-clay-text transition-[transform,box-shadow,background-color] duration-200 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/60 before:content-[''] before:absolute before:-inset-1.5"
        >
          <MenuIcon size={19} className="text-clay-text transition-transform active:scale-90" aria-hidden="true" />
          {totalSidebarBadgeCount > 0 && (
            <span
              className={`absolute -top-1.5 -right-1.5 flex min-h-4 min-w-4 items-center justify-center rounded-full px-1 font-nunito text-[9.5px] font-extrabold leading-none shadow-sm border border-clay-highlight/80 ${
                hasUrgentAlert
                  ? "bg-clay-expense text-white animate-pulse motion-reduce:animate-none"
                  : "bg-clay-primary text-white"
              }`}
            >
              {totalSidebarBadgeCount > 99 ? "99+" : totalSidebarBadgeCount}
            </span>
          )}
        </button>
      </div>

      {/* =========================================================================
          Global Sidebar Drawer (Claymorphism, Backdrop Blur, overscroll-contain)
          ========================================================================= */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[1050] bg-clay-overlay/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="sidebar-drawer-user"
        aria-label={t("home.menu") || "Menu điều hướng"}
        className={`fixed top-0 left-0 bottom-0 z-[1051] w-[82vw] max-w-xs h-full bg-clay-bg border-r border-clay-highlight/60 shadow-clay-modal flex flex-col transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-3.5 border-b border-clay-border/40 bg-clay-surface/60 pt-[calc(var(--zaui-safe-area-inset-top,env(safe-area-inset-top,0px))+14px)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              size="sm"
              src={user?.avatarUrl || ""}
              positionX={user?.avatarPositionX}
              positionY={user?.avatarPositionY}
              className="border-2 border-clay-primary shadow-clay-raised !w-10 !h-10 shrink-0"
            />
            <div className="min-w-0">
              <h2 id="sidebar-drawer-user" className="font-baloo font-bold text-sm text-clay-text truncate">
                {user?.fullName || t("common.user")}
              </h2>
              <p className="font-nunito text-xs text-clay-text-muted truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label={t("home.closeMenu") || "Đóng menu"}
            className="relative flex items-center justify-center w-9 h-9 rounded-full bg-clay-surface border border-clay-highlight/50 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed text-clay-text transition-[transform,box-shadow,background-color] duration-200 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/60 shrink-0 before:content-[''] before:absolute before:-inset-1.5"
          >
            <CloseIcon size={17} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Navigation Body (overscroll-contain) */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-4 pb-[calc(env(safe-area-inset-bottom,0px)+24px)]">
          {/* Device Account Switcher pill */}
          {savedAccounts.length > 1 && (
            <div className="p-2.5 rounded-clay-sm bg-clay-surface/80 border border-clay-highlight/50 shadow-clay-raised flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <UsersIcon size={16} className="text-clay-primary shrink-0" />
                <span className="font-nunito text-xs font-semibold text-clay-text truncate">
                  {t("auth.switcher.cardTitle") !== "auth.switcher.cardTitle"
                    ? t("auth.switcher.cardTitle")
                    : "Tài khoản trên thiết bị"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleNavigate("/profile")}
                className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full bg-clay-primary text-white text-xs font-bold shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed transition-[transform,box-shadow,background-color] duration-200 cursor-pointer touch-manipulation"
              >
                <span className="tabular-nums">{savedAccounts.length}</span>
                <ChevronRightIcon size={12} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Admin Control Center */}
          <PermissionGate permission={PERMISSIONS.USER_READ}>
            <button
              type="button"
              onClick={() => handleNavigate("/admin")}
              className="flex w-full items-center justify-between rounded-clay-sm border border-clay-highlight/40 bg-clay-primary/15 p-3 text-left shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed transition-[transform,box-shadow,background-color] duration-200 touch-manipulation cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="rounded-clay-sm bg-clay-primary p-1.5 text-clay-on-primary shrink-0 shadow-sm">
                  <ShieldIcon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-baloo font-bold text-xs text-clay-text truncate">
                    {t("admin.controlCenter")}
                  </span>
                  <span className="block text-[11px] text-clay-text-muted truncate">
                    {t("admin.manageUsersAndRoles")}
                  </span>
                </span>
              </span>
              <ChevronRightIcon size={16} className="text-clay-primary shrink-0" aria-hidden="true" />
            </button>
          </PermissionGate>

          {/* Overview (Tổng quan) - Dưới Trung tâm quản trị, ngay trên Trợ lý FinWise AI */}
          <PermissionGate permission={PERMISSIONS.REPORT_READ}>
            <DrawerItem
              icon={ReportIcon}
              label={t("home.overview") || "Tổng quan"}
              onClick={() => handleNavigate("/")}
              tone="primary"
            />
          </PermissionGate>

          {/* AI & Smart Query Section */}
          <div>
            <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider px-1 mb-2">
              {t("home.aiAssistant")}
            </h3>
            <div className="flex flex-col gap-1.5">
              <PermissionGate permission={PERMISSIONS.AI_ASSISTANT_USE}>
                <DrawerItem
                  icon={AIAssistantIcon}
                  label={t("home.aiAssistant")}
                  onClick={() => handleNavigate("/ai-assistant")}
                  tone="primary"
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.QUERY_EXECUTE}>
                <DrawerItem
                  icon={LightbulbIcon}
                  label={t("home.smartQuery")}
                  onClick={() => handleNavigate("/query")}
                  tone="info"
                />
              </PermissionGate>
            </div>
          </div>

          {/* Advanced Features */}
          <PermissionGate
            permissions={[
              PERMISSIONS.FORECAST_READ,
              PERMISSIONS.SIMULATION_READ,
              PERMISSIONS.ANOMALY_READ,
            ]}
            mode="any"
          >
            <div>
              <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider px-1 mb-2">
                {t("home.advancedFeatures")}
              </h3>
              <div className="flex flex-col gap-1.5">
                <PermissionGate permission={PERMISSIONS.FORECAST_READ}>
                  <DrawerItem
                    icon={TrendingUpIcon}
                    label={t("home.forecast")}
                    onClick={() => handleNavigate("/forecast")}
                  />
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.SIMULATION_READ}>
                  <DrawerItem
                    icon={ZapIcon}
                    label={t("home.simulations")}
                    onClick={() => handleNavigate("/simulations")}
                  />
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.ANOMALY_READ}>
                  <DrawerItem
                    icon={AlertTriangleIcon}
                    label={t("home.anomalies")}
                    onClick={() => handleNavigate("/anomalies")}
                  />
                </PermissionGate>
              </div>
            </div>
          </PermissionGate>

          {/* Core Financial Modules */}
          <div>
            <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider px-1 mb-2">
              {t("home.coreModules")}
            </h3>
            <div className="flex flex-col gap-1.5">
              <PermissionGate permission={PERMISSIONS.WALLET_READ}>
                <DrawerItem
                  icon={WalletIcon}
                  label={t("home.wallets")}
                  onClick={() => handleNavigate("/wallets")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.TRANSACTION_READ}>
                <DrawerItem
                  icon={TransactionIcon}
                  label={t("home.transactions")}
                  onClick={() => handleNavigate("/transactions")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.RECURRING_TRANSACTION_READ}>
                <DrawerItem
                  icon={ClockIcon}
                  label={t("home.recurringTransactions")}
                  onClick={() => handleNavigate("/recurring-transactions")}
                  badge={
                    recurringAlertCount > 0 ? (
                      <span
                        className={`flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-sm ${
                          hasDueTodayOrOverdue
                            ? "bg-clay-expense text-white animate-pulse motion-reduce:animate-none"
                            : "bg-clay-warning text-clay-text"
                        }`}
                      >
                        {recurringAlertCount > 99 ? "99+" : recurringAlertCount}
                      </span>
                    ) : undefined
                  }
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.TRANSFER_READ}>
                <DrawerItem
                  icon={TransferIcon}
                  label={t("home.transfers")}
                  onClick={() => handleNavigate("/transfers")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.BUDGET_READ}>
                <DrawerItem
                  icon={BudgetIcon}
                  label={t("home.budgets")}
                  onClick={() => handleNavigate("/budgets")}
                  badge={
                    budgetAlertCount > 0 ? (
                      <span
                        className={`flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-sm ${
                          hasExceededBudget
                            ? "bg-clay-expense text-white animate-pulse motion-reduce:animate-none"
                            : "bg-clay-warning text-clay-text"
                        }`}
                      >
                        {budgetAlertCount > 99 ? "99+" : budgetAlertCount}
                      </span>
                    ) : undefined
                  }
                />
              </PermissionGate>
              <DrawerItem
                icon={PiggyBankIcon}
                label={t("home.savings")}
                onClick={() => handleNavigate("/savings")}
                badge={
                  savingsDueSoonCount > 0 ? (
                    <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-nunito text-xs font-extrabold tabular-nums shadow-sm bg-clay-warning text-clay-text animate-pulse motion-reduce:animate-none">
                      {savingsDueSoonCount > 99 ? "99+" : savingsDueSoonCount}
                    </span>
                  ) : undefined
                }
              />
              <PermissionGate permission={PERMISSIONS.SAVING_GOAL_READ}>
                <DrawerItem
                  icon={SavingGoalIcon}
                  label={t("home.savingGoals")}
                  onClick={() => handleNavigate("/saving-goals")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.DEBT_READ}>
                <DrawerItem
                  icon={DebtIcon}
                  label={t("home.debts")}
                  onClick={() => handleNavigate("/debts")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.CATEGORY_READ}>
                <DrawerItem
                  icon={FoodIcon}
                  label={t("home.categories")}
                  onClick={() => handleNavigate("/categories")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.STATEMENT_READ}>
                <DrawerItem
                  icon={DocumentIcon}
                  label={t("home.statements")}
                  onClick={() => handleNavigate("/statements")}
                />
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.NOTIFICATION_READ}>
                <DrawerItem
                  icon={NotificationIcon}
                  label={t("home.notifications")}
                  onClick={() => handleNavigate("/notifications")}
                  badge={
                    unreadCount > 0 ? (
                      <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-clay-primary px-1.5 font-nunito text-xs font-extrabold tabular-nums text-white shadow-sm">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    ) : undefined
                  }
                />
              </PermissionGate>
            </div>
          </div>

          {/* System & Utilities Section */}
          <div>
            <h3 className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider px-1 mb-2">
              {t("home.systemUtilities") || "Hệ thống & Tiện ích"}
            </h3>
            <div className="flex flex-col gap-1.5">
              <DrawerItem
                icon={ServerIcon}
                label={t("dataManagement.header")}
                onClick={() => handleNavigate("/data-management")}
              />
              <DrawerItem
                icon={UserIcon}
                label={t("home.profile")}
                onClick={() => handleNavigate("/profile")}
              />
              {showStyleGuide && (
                <DrawerItem
                  icon={SparklesIcon}
                  label={t("home.styleGuide")}
                  onClick={() => handleNavigate("/style-guide")}
                />
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

