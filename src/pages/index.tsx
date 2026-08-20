import React from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/stores/auth-store";
import {
  AIAssistantIcon,
  ClockIcon,
  IconGradients,
  LightbulbIcon,
  NotificationIcon,
  ReportIcon,
  ShieldIcon,
} from "@/components/ui/icons";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { PERMISSIONS } from "@/common/constants";
import { useI18n } from "@/i18n";

function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useI18n();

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
        {/* Core AI & Query */}
        <Button
          variant="primary"
          fullWidth
          onClick={() => navigate("/ai-assistant")}
          className="gap-2"
        >
          {t("home.aiAssistant")}
        </Button>

        <Button
          variant="secondary"
          fullWidth
          onClick={() => navigate("/query")}
          className="gap-2 bg-clay-info-soft"
        >
          {t("home.smartQuery")}
        </Button>

        {/* Upgraded Advanced Intelligence Suite */}
        <div className="pt-2 pb-1">
          <span className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
            {t("home.advancedFeatures")}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              onClick={() => navigate("/forecast")}
              className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto"
            >
              <ReportIcon size={20} />
              <span>{t("home.forecast")}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate("/simulations")}
              className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto"
            >
              <LightbulbIcon size={20} />
              <span>{t("home.simulations")}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate("/anomalies")}
              className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto"
            >
              <NotificationIcon size={20} />
              <span>{t("home.anomalies")}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate("/subscriptions")}
              className="text-xs py-2 px-2.5 flex flex-col items-center justify-center gap-1 h-auto"
            >
              <ClockIcon size={20} />
              <span>{t("home.subscriptions")}</span>
            </Button>
          </div>
        </div>

        {/* Core Financial Modules */}
        <div className="pt-1 pb-1">
          <span className="text-[11px] font-bold text-clay-text-muted uppercase tracking-wider block px-1 mb-2">
            {t("home.coreModules")}
          </span>
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/wallets")}
              className="gap-2"
            >
              {t("home.wallets")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/transactions")}
            >
              {t("home.transactions")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/recurring-transactions")}
              className="gap-2"
            >
              {t("home.recurringTransactions")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/transfers")}
            >
              {t("home.transfers")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/budgets")}
            >
              {t("home.budgets")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/saving-goals")}
            >
              {t("home.savingGoals")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/categories")}
            >
              {t("home.categories")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/reports")}
            >
              {t("home.reports")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/notifications")}
            >
              {t("home.notifications")}
            </Button>
            <PermissionGate permission={PERMISSIONS.ROLE_READ}>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate("/roles")}
                className="gap-2 bg-clay-primary/10 text-clay-primary font-bold"
              >
                <span>{t("rbac.header")}</span>
              </Button>
            </PermissionGate>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/profile")}
            >
              {t("home.profile")}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/style-guide")}
            >
              {t("home.styleGuide")}
            </Button>
          </div>
        </div>
      </div>
    </Page>
  );
}

export default HomePage;
