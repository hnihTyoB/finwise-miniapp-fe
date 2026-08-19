import React from "react";
import { Header, Page, useSnackbar } from "zmp-ui";
import { Card } from "@/components/ui/Card";
import { useConvertToReminder, useDiscoveredSubscriptions } from "@/hooks/use-subscriptions";
import { useI18n } from "@/i18n";
import { DiscoveredSubscription } from "@/types/subscription";
import { businessWallTimeToIso } from "@/lib/business-time";
import { SubscriptionCard } from "./components/SubscriptionCard";
import { SubscriptionSkeleton } from "./components/SubscriptionSkeleton";

const SubscriptionsPage: React.FC = () => {
  const { t } = useI18n();
  const { openSnackbar } = useSnackbar();

  const discoveryQuery = useDiscoveredSubscriptions();
  const convertMutation = useConvertToReminder();

  const items = discoveryQuery.data?.data.items || [];
  const isLoading = discoveryQuery.isLoading;

  const handleConvert = async (sub: DiscoveredSubscription) => {
    try {
      const remindDate = businessWallTimeToIso(`${sub.nextExpectedAt}T09:00`);
      await convertMutation.mutateAsync({
        merchantName: sub.merchantName,
        amount: sub.latestAmount,
        frequency: sub.frequency,
        remindAt: remindDate,
        categoryId: sub.categoryId,
      });

      openSnackbar({
        type: "success",
        text: t("subscriptions.convertSuccess", { name: sub.merchantName }),
      });
    } catch (e) {
      openSnackbar({
        type: "error",
        text: t("common.error"),
      });
    }
  };

  return (
    <Page className="page min-h-screen pb-12 bg-clay-bg">
      <Header title={t("subscriptions.pageTitle")} showBackIcon={true} />

      <div className="p-4 space-y-5 max-w-md mx-auto">
        {/* Banner */}
        <Card className="p-4 space-y-1 bg-clay-surface border border-clay-primary/30 shadow-clay-raised">
          <h3 className="font-bold text-sm text-clay-primary font-baloo">
            {t("subscriptions.bannerTitle")}
          </h3>
          <p className="text-xs text-clay-text-muted leading-relaxed font-medium">
            {t("subscriptions.bannerDesc")}
          </p>
        </Card>

        {/* Subscriptions List */}
        <div className="space-y-3">
          <h3 className="clay-title-h3 text-clay-text text-sm font-baloo">
            {t("subscriptions.discoveredTitle")} ({items.length})
          </h3>

          {isLoading && <SubscriptionSkeleton />}

          {!isLoading && discoveryQuery.isError && (
            <Card className="space-y-3 border border-clay-expense/30 bg-clay-expense-soft p-5 text-center">
              <p className="text-xs font-bold text-clay-expense">{t("subscriptions.fetchError")}</p>
              <button
                type="button"
                onClick={() => void discoveryQuery.refetch()}
                className="rounded-clay-sm bg-clay-surface px-4 py-2 font-baloo text-sm font-bold text-clay-text shadow-clay-raised transition-all duration-200 ease-in-out active:translate-y-[2px] active:shadow-clay-pressed"
              >
                {t("common.retry")}
              </button>
            </Card>
          )}

          {!isLoading && !discoveryQuery.isError && items.length === 0 && (
            <Card className="text-center py-6 text-clay-text-muted space-y-1 p-5">
              <p className="text-sm font-bold text-clay-text">{t("subscriptions.noSubscriptionsTitle")}</p>
              <p className="text-xs">{t("subscriptions.noSubscriptionsDesc")}</p>
            </Card>
          )}

          {!isLoading && !discoveryQuery.isError && items.length > 0 && (
            <div className="space-y-3">
              {items.map((item) => (
                <SubscriptionCard
                  key={`${item.merchantName}-${item.categoryId}-${item.frequency}`}
                  item={item}
                  onConvertToReminder={handleConvert}
                  isConverting={convertMutation.isPending && convertMutation.variables?.merchantName === item.merchantName}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Page>
  );
};

export default SubscriptionsPage;
