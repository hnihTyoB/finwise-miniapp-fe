import React, { useEffect, useMemo, useState } from "react";
import { Header, Page, useNavigate } from "zmp-ui";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { Tabs } from "@/components/ui/Tabs";
import { IconGradients, KeyIcon, NotificationIcon } from "@/components/ui/icons";
import { PERMISSIONS } from "@/common/constants";
import { usePermission } from "@/hooks/use-permission";
import { useI18n } from "@/i18n";
import { ApiKeyPanel } from "./components/ApiKeyPanel";
import { WebhookPanel } from "./components/WebhookPanel";

type IntegrationTab = "apiKeys" | "webhooks";

const IntegrationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { permissions, hasPermission } = usePermission();
  const canReadApiKeys = hasPermission(PERMISSIONS.API_KEY_READ);
  const canReadWebhooks = hasPermission(PERMISSIONS.WEBHOOK_READ);
  const [activeTab, setActiveTab] = useState<IntegrationTab>(canReadApiKeys ? "apiKeys" : "webhooks");
  const tabs = useMemo(() => [
    ...(canReadApiKeys ? [{ key: "apiKeys", label: t("integrations.tabs.apiKeys") }] : []),
    ...(canReadWebhooks ? [{ key: "webhooks", label: t("integrations.tabs.webhooks") }] : []),
  ], [canReadApiKeys, canReadWebhooks, t]);

  useEffect(() => {
    if (activeTab === "apiKeys" && !canReadApiKeys && canReadWebhooks) setActiveTab("webhooks");
    if (activeTab === "webhooks" && !canReadWebhooks && canReadApiKeys) setActiveTab("apiKeys");
  }, [activeTab, canReadApiKeys, canReadWebhooks]);

  if (!canReadApiKeys && !canReadWebhooks) return <AccessDenied />;

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t("integrations.header")} showBackIcon onBackClick={() => navigate("/admin")} />
      <IconGradients />
      <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pt-6">
        <div className="flex items-center gap-3 px-1">
          <span className="relative flex h-12 w-16 items-center justify-center">
            <span className="absolute left-0 rounded-clay-sm bg-clay-primary p-2 text-clay-on-primary shadow-clay-raised"><KeyIcon size={20} /></span>
            <span className="absolute right-0 rounded-clay-sm bg-clay-info p-2 text-clay-on-primary shadow-clay-raised"><NotificationIcon size={20} /></span>
          </span>
          <div><h1 className="clay-title-h1">{t("integrations.title")}</h1><p className="text-sm text-clay-text-muted">{t("integrations.subtitle")}</p></div>
        </div>

        {tabs.length > 1 && <Tabs tabs={tabs} activeTab={activeTab} onChange={(key) => setActiveTab(key as IntegrationTab)} />}

        {activeTab === "apiKeys" && canReadApiKeys ? (
          <ApiKeyPanel
            canCreate={hasPermission(PERMISSIONS.API_KEY_CREATE)}
            canDelete={hasPermission(PERMISSIONS.API_KEY_DELETE)}
            allowedPermissions={permissions}
          />
        ) : canReadWebhooks ? (
          <WebhookPanel
            canCreate={hasPermission(PERMISSIONS.WEBHOOK_CREATE)}
            canUpdate={hasPermission(PERMISSIONS.WEBHOOK_UPDATE)}
            canDelete={hasPermission(PERMISSIONS.WEBHOOK_DELETE)}
            canTest={hasPermission(PERMISSIONS.WEBHOOK_TEST)}
          />
        ) : null}
      </main>
    </Page>
  );
};

export default IntegrationsPage;
