import React from "react";
import { Header, Page } from "zmp-ui";
import { Card } from "@/components/ui/Card";
import { useRecentAnomalies } from "@/hooks/use-anomalies";
import { useI18n } from "@/i18n";
import { AnomalyAlertCard } from "./components/AnomalyAlertCard";
import { AnomalyChecker } from "./components/AnomalyChecker";
import { AnomalySkeleton } from "./components/AnomalySkeleton";

const AnomaliesPage: React.FC = () => {
  const { t } = useI18n();
  const recentQuery = useRecentAnomalies();

  const items = recentQuery.data?.data || [];
  const isLoading = recentQuery.isLoading;

  return (
    <Page className="page min-h-screen pb-12 bg-clay-bg">
      <Header title={t("anomalies.pageTitle")} showBackIcon={true} />

      <div className="p-4 space-y-5 max-w-md mx-auto">
        {/* Interactive Realtime Evaluator */}
        <AnomalyChecker />

        {/* Flagged Anomalies Section */}
        <div className="space-y-3">
          <h3 className="clay-title-h3 text-clay-text text-sm font-baloo">
            {t("anomalies.flaggedHistoryTitle")} ({items.length})
          </h3>

          {isLoading && <AnomalySkeleton />}

          {!isLoading && recentQuery.isError && (
            <Card className="space-y-3 border border-clay-expense/30 bg-clay-expense-soft p-5 text-center">
              <p className="text-xs font-bold text-clay-expense">{t("anomalies.historyFetchError")}</p>
              <button
                type="button"
                onClick={() => void recentQuery.refetch()}
                className="rounded-clay-sm bg-clay-surface px-4 py-2 font-baloo text-sm font-bold text-clay-text shadow-clay-raised transition-all duration-200 ease-in-out active:translate-y-[2px] active:shadow-clay-pressed"
              >
                {t("common.retry")}
              </button>
            </Card>
          )}

          {!isLoading && !recentQuery.isError && items.length === 0 && (
            <Card className="text-center py-6 text-clay-text-muted space-y-1 p-5">
              <p className="text-sm font-bold text-clay-text">{t("anomalies.noAnomaliesTitle")}</p>
              <p className="text-xs">{t("anomalies.noAnomaliesDesc")}</p>
            </Card>
          )}

          {!isLoading && !recentQuery.isError && items.length > 0 && (
            <div className="space-y-3">
              {items.map((item) => (
                <AnomalyAlertCard key={item.transactionId} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Page>
  );
};

export default AnomaliesPage;
