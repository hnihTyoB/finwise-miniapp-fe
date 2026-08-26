import React from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/stores/auth-store";
import {
  AIAssistantIcon,
  AlertTriangleIcon,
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

function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useI18n();
  const showStyleGuide = user?.role.name !== SYSTEM_ROLES.USER;

  return (
    <Page className="page flex flex-col justify-between py-8">
      <Header title={t("home.header")} showBackIcon={false} />
      <IconGradients />

      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
        {/* Logo/Avatar Area */}
        <div className="relative">
          <Avatar
            size="lg"
            src={user?.avatarUrl || ""}
            positionX={user?.avatarPositionX}
            positionY={user?.avatarPositionY}
            className="border-clay-primary shadow-clay-hover"
          />
          <div className="absolute -bottom-2 -right-2 bg-clay-primary text-clay-on-primary p-2 rounded-full shadow-clay-raised border border-clay-highlight">
            <AIAssistantIcon size={20} />
          </div>
        </div>

        {/* Text Area */}
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">{t("home.greeting", { name: user?.fullName || t("common.user") })}</h1>
          <h2 className="clay-title-h3 text-clay-text">{t("home.subtitle")}</h2>
          <p className="clay-caption max-w-xs mx-auto">
            {t("home.account")} <span className="font-semibold text-clay-primary">{user?.email}</span>
          </p>
        </div>

        {/* Info Card */}
        <Card className="w-full max-w-sm">
          <h3 className="font-baloo font-bold text-clay-text text-base mb-1">{t("home.authTitle")}</h3>
          <p className="text-xs text-clay-text-muted">
            {t("home.authDescription")}
          </p>
        </Card>
      </div>

      {/* Navigation CTA */}
      <div className="px-4 w-full max-w-sm mx-auto flex flex-col gap-3">
        <PermissionGate permission={PERMISSIONS.USER_READ}>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-primary/10 p-4 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-clay-sm bg-clay-primary p-2 text-clay-on-primary">
                <ShieldIcon size={24} />
              </span>
              <span>
                <span className="block font-baloo font-bold text-clay-text">{t('admin.controlCenter')}</span>
                <span className="block text-xs text-clay-text-muted">{t('admin.manageUsersAndRoles')}</span>
              </span>
            </span>
            <ChevronRightIcon />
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
            PERMISSIONS.SUBSCRIPTION_READ,
          ]}
          mode="any"
        >
          <div className="pt-2 pb-1">
            <span className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
              {t("home.advancedFeatures")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <PermissionGate permission={PERMISSIONS.FORECAST_READ}>
                <Button variant="secondary" onClick={() => navigate("/forecast")} className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto">
                  <span>{t("home.forecast")}</span>
                </Button>
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.SIMULATION_READ}>
                <Button variant="secondary" onClick={() => navigate("/simulations")} className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto">
                  <span>{t("home.simulations")}</span>
                </Button>
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.ANOMALY_READ}>
                <Button variant="secondary" onClick={() => navigate("/anomalies")} className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto">
                  <span>{t("home.anomalies")}</span>
                </Button>
              </PermissionGate>
              <PermissionGate permission={PERMISSIONS.SUBSCRIPTION_READ}>
                <Button variant="secondary" onClick={() => navigate("/subscriptions")} className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto">
                  <span>{t("home.subscriptions")}</span>
                </Button>
              </PermissionGate>
            </div>
          </div>
        </PermissionGate>

        {/* Core Financial Modules */}
        <div className="pt-1 pb-1">
          <span className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
            {t("home.coreModules")}
          </span>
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
              <Button variant="secondary" fullWidth onClick={() => navigate("/recurring-transactions")} className="gap-2">
                {t("home.recurringTransactions")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.TRANSFER_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/transfers")}>
                {t("home.transfers")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.BUDGET_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/budgets")}>
                {t("home.budgets")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.SAVING_GOAL_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/saving-goals")}>
                {t("home.savingGoals")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.CATEGORY_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/categories")}>
                {t("home.categories")}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.NOTIFICATION_READ}>
              <Button variant="secondary" fullWidth onClick={() => navigate("/notifications")}>
                {t("home.notifications")}
              </Button>
            </PermissionGate>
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
