import React, { useState } from "react";
import { Header, Page } from "zmp-ui";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useBudgetDepletion, useForecastRunway } from "@/hooks/use-forecast";
import { useI18n } from "@/i18n";
import { ForecastRunwayCard } from "./components/ForecastRunwayCard";
import { BudgetDepletionList } from "./components/BudgetDepletionList";
import { ForecastSkeleton } from "./components/ForecastSkeleton";

const HORIZON_DAYS = [14, 30, 60, 90] as const;

const ForecastPage: React.FC = () => {
  const { t } = useI18n();
  const [horizonDays, setHorizonDays] = useState("30");
  const horizonTabs = HORIZON_DAYS.map((days) => ({
    key: String(days),
    label: t("forecast.horizonOption", { days }),
  }));

  const runwayQuery = useForecastRunway({
    horizonDays: parseInt(horizonDays, 10),
  });
  const depletionQuery = useBudgetDepletion();

  const isLoading = runwayQuery.isLoading || depletionQuery.isLoading;
  const isError = runwayQuery.isError || depletionQuery.isError;

  return (
    <Page className="page min-h-screen pb-12 bg-clay-bg">
      <Header title={t("forecast.pageTitle")} showBackIcon={true} />

      <div className="p-4 space-y-5 max-w-md mx-auto">
        {/* Horizon Selector Tabs */}
        <div className="space-y-2">
          <label className="clay-caption uppercase text-clay-text-muted font-bold text-[10px] tracking-wider">
            {t("forecast.selectHorizon")}
          </label>
          <Tabs
            tabs={horizonTabs}
            activeTab={horizonDays}
            onChange={(tab) => setHorizonDays(tab)}
          />
        </div>

        {/* Loading State */}
        {isLoading && <ForecastSkeleton />}

        {/* Error State */}
        {isError && !isLoading && (
          <Card className="p-5 text-center space-y-3 border border-clay-expense/30 bg-clay-expense-soft">
            <p className="text-clay-expense font-bold text-sm">{t("common.error")}</p>
            <p className="text-xs text-clay-text-muted">{t("forecast.fetchError")}</p>
            <Button
              variant="secondary"
              onClick={() => {
                runwayQuery.refetch();
                depletionQuery.refetch();
              }}
              className="mx-auto px-4 text-sm"
            >
              {t("common.retry")}
            </Button>
          </Card>
        )}

        {/* Main Content */}
        {!isLoading && !isError && runwayQuery.data?.data && (
          <>
            <ForecastRunwayCard data={runwayQuery.data.data} />

            <div className="space-y-3 pt-2">
              <h3 className="clay-title-h3 text-clay-text text-sm font-baloo">
                {t("forecast.budgetDepletionTitle")}
              </h3>

              <BudgetDepletionList items={depletionQuery.data?.data.items || []} />
            </div>
          </>
        )}
      </div>
    </Page>
  );
};

export default ForecastPage;
