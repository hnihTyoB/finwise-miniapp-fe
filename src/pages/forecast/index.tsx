import React, { useEffect, useState } from "react";
import { Header, Page, useLocation, useNavigate } from "zmp-ui";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useBudgetDepletion, useForecastRunway } from "@/hooks/use-forecast";
import { useI18n } from "@/i18n";
import { ForecastRunwayCard } from "./components/ForecastRunwayCard";
import { BudgetDepletionList } from "./components/BudgetDepletionList";
import { ForecastSkeleton } from "./components/ForecastSkeleton";
import { ForecastSimulationTab } from "./components/ForecastSimulationTab";

const HORIZON_DAYS = [14, 30, 60, 90] as const;
type ForecastTabKey = "runway" | "simulation";

function resolveTabFromSearch(search: string): ForecastTabKey {
  const params = new URLSearchParams(search);
  return params.get("tab") === "simulation" ? "simulation" : "runway";
}

const ForecastPage: React.FC = () => {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ForecastTabKey>(() => resolveTabFromSearch(location.search));
  const [horizonDays, setHorizonDays] = useState<number>(30);

  useEffect(() => {
    setActiveTab(resolveTabFromSearch(location.search));
  }, [location.search]);

  const handleTabChange = (nextTab: string) => {
    const resolved: ForecastTabKey = nextTab === "simulation" ? "simulation" : "runway";
    setActiveTab(resolved);
    navigate(resolved === "simulation" ? "/forecast?tab=simulation" : "/forecast", { replace: true });
  };

  const mainTabs = [
    { key: "runway", label: t("forecast.tabRunway") },
    { key: "simulation", label: t("forecast.tabSimulation") },
  ];

  const runwayQuery = useForecastRunway({
    horizonDays,
  });
  const depletionQuery = useBudgetDepletion();

  const isLoading = runwayQuery.isLoading || depletionQuery.isLoading;
  const isError = runwayQuery.isError || depletionQuery.isError;

  return (
    <Page className="page">
      <Header title={t("forecast.pageTitle")} showBackIcon={true} />

      <div className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-16">
        <Tabs
          tabs={mainTabs}
          activeTab={activeTab}
          onChange={handleTabChange}
        />

        {activeTab === "runway" ? (
          <>
            {/* Horizon Pill Selector */}
            <div className="space-y-2">
              <label className="clay-caption uppercase text-clay-text-muted font-bold text-[10px] tracking-wider">
                {t("forecast.selectHorizon")}
              </label>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("forecast.selectHorizon")}>
                {HORIZON_DAYS.map((days) => {
                  const isActive = horizonDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setHorizonDays(days)}
                      aria-pressed={isActive}
                      className={`rounded-clay-sm py-2 px-2 text-xs font-baloo font-bold transition-all duration-200 cursor-pointer ${
                        isActive
                          ? "bg-clay-primary text-white shadow-clay-raised"
                          : "bg-clay-surface/80 text-clay-text-muted shadow-clay-pressed hover:text-clay-text"
                      }`}
                    >
                      {t("forecast.horizonOption", { days })}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Loading State */}
            {isLoading && <ForecastSkeleton />}

            {/* Error State */}
            {isError && !isLoading && (
              <Card className="p-5 text-center space-y-3 border border-clay-expense/30 bg-clay-expense/10">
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
          </>
        ) : (
          <ForecastSimulationTab />
        )}
      </div>
    </Page>
  );
};

export default ForecastPage;
