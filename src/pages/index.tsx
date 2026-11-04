import React, { useEffect, useMemo, useState } from "react";
import { Header, Page, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  IconGradients,
  ReportIcon,
} from "@/components/ui/icons";
import { GuestModeBanner } from "@/components/shared/GuestModeBanner";
import { PERMISSIONS } from "@/common/constants";
import { useI18n } from "@/i18n";
import {
  useBudgetPerformanceReport,
  useCashFlowReport,
  useReportOverview,
  useSpendingReport,
} from "@/hooks/use-reports";
import { useWalletSearch } from "@/hooks/use-wallets";
import { usePermission } from "@/hooks/use-permission";
import {
  addCalendarDays,
  businessDateStartIso,
  instantToBusinessDate,
  todayInBusinessTime,
} from "@/lib/business-time";
import { ReportPeriodPreset, ReportQuery } from "@/types/report";
import { TransactionType } from "@/types/category";
import { AIInsightsPreview } from "@/pages/reports/components/AIInsightsPreview";
import { BudgetAnalytics } from "@/pages/reports/components/BudgetAnalytics";
import { CashFlowChart } from "@/pages/reports/components/CashFlowChart";
import { CategoryDistribution } from "@/pages/reports/components/CategoryDistribution";
import { OverviewMetrics } from "@/pages/reports/components/OverviewMetrics";
import { ReportFilters } from "@/pages/reports/components/ReportFilters";
import { ReportEmptyState, ReportErrorState, ReportSectionSkeleton } from "@/pages/reports/components/ReportState";
import { SavingGoalsAnalytics } from "@/pages/reports/components/SavingGoalsAnalytics";
import { RadialFloatingButton } from "@/components/shared/RadialFloatingButton";

function initialCustomDates(): { from: string; to: string } {
  const today = todayInBusinessTime();
  return {
    from: `${today.slice(0, 7)}-01`,
    to: today,
  };
}

function toInclusiveBoundary(value: string, endBoundary: boolean): string {
  return businessDateStartIso(endBoundary ? addCalendarDays(value, 1) : value);
}

function HomePage() {
  const navigate = useNavigate();
  const { t, formatDate } = useI18n();
  const { hasPermission } = usePermission();

  const canReadWallets = hasPermission(PERMISSIONS.WALLET_READ);
  const canReadTransactions = hasPermission(PERMISSIONS.TRANSACTION_READ);
  const canReadBudgets = hasPermission(PERMISSIONS.BUDGET_READ);
  const canReadSavingGoals = hasPermission(PERMISSIONS.SAVING_GOAL_READ);

  // Overview / Reports State
  const initialDates = useMemo(initialCustomDates, []);
  const [period, setPeriod] = useState<ReportPeriodPreset>("MONTH");
  const [dateFrom, setDateFrom] = useState(initialDates.from);
  const [dateTo, setDateTo] = useState(initialDates.to);
  const [walletId, setWalletId] = useState("");
  const [spendingScope, setSpendingScope] = useState<"ALL" | "PERSONAL" | "SHARED">("ALL");
  const [activeCurrency, setActiveCurrency] = useState("");

  // Overview Report Queries
  const walletsQuery = useWalletSearch({ includeArchived: false, sortBy: "name", order: "asc" }, true);
  const wallets = walletsQuery.data?.data || [];
  const selectedWallet = wallets.find((wallet) => wallet.id === walletId);
  const customDatesComplete = Boolean(dateFrom && dateTo);
  const customDateOrderValid = customDatesComplete && dateFrom <= dateTo;
  const queryEnabled = period !== "CUSTOM" || customDateOrderValid;
  const dateError = period === "CUSTOM" && (!customDatesComplete || !customDateOrderValid)
    ? t(customDatesComplete ? "report.filters.invalidRange" : "report.filters.requiredRange")
    : undefined;

  const reportQuery = useMemo<ReportQuery>(() => ({
    period,
    ...(period === "CUSTOM" && customDateOrderValid ? {
      dateFrom: toInclusiveBoundary(dateFrom, false),
      dateTo: toInclusiveBoundary(dateTo, true),
    } : {}),
    ...(walletId ? { walletId } : {}),
    spendingScope: spendingScope === "ALL" ? undefined : spendingScope,
    granularity: "AUTO",
  }), [customDateOrderValid, dateFrom, dateTo, period, walletId, spendingScope]);

  const overviewQuery = useReportOverview(reportQuery, queryEnabled);
  const cashFlowQuery = useCashFlowReport(reportQuery, queryEnabled);
  const spendingQuery = useSpendingReport(reportQuery, queryEnabled);
  const budgetQuery = useBudgetPerformanceReport(reportQuery, queryEnabled);
  const overview = overviewQuery.data?.data;

  const availableCurrencies = useMemo(() => {
    if (!overview) return [];
    return Array.from(new Set([
      ...(overview.metricsByCurrency || []).map((item) => item.currency),
      ...(overview.budgets?.byType || []).map((item) => item.currency),
      ...(overview.savingGoals?.byCurrency || []).map((item) => item.currency),
    ])).sort();
  }, [overview]);

  useEffect(() => {
    if (selectedWallet && availableCurrencies.includes(selectedWallet.currency)) {
      setActiveCurrency(selectedWallet.currency);
      return;
    }
    if (activeCurrency && availableCurrencies.includes(activeCurrency)) return;
    const defaultCurrency = wallets.find((wallet) => wallet.isDefault)?.currency;
    setActiveCurrency((defaultCurrency && availableCurrencies.includes(defaultCurrency)) ? defaultCurrency : (availableCurrencies[0] || ""));
  }, [activeCurrency, availableCurrencies, selectedWallet, wallets]);

  const metric = overview?.metricsByCurrency?.find((item) => item.currency === activeCurrency);
  const currencyWallets = overview?.wallets?.items?.filter((wallet) => wallet.currency === activeCurrency) || [];
  const cashFlow = cashFlowQuery.data?.data;
  const cashFlowTotal = cashFlow?.totalsByCurrency?.find((item) => item.currency === activeCurrency);
  const categoryData = spendingQuery.data?.data?.currencies?.find((item) => item.currency === activeCurrency);
  const currencyBudgets = budgetQuery.data?.data?.budgets?.filter((item) => item.currency === activeCurrency) || [];
  const isRefreshing = [overviewQuery, cashFlowQuery, spendingQuery, budgetQuery].some((query) => query.isFetching && !query.isLoading);

  const handleWalletChange = (value: string) => {
    setWalletId(value);
    const wallet = wallets.find((item) => item.id === value);
    if (wallet) {
      setActiveCurrency(wallet.currency);
    }
  };

  const resetFilters = () => {
    setPeriod("MONTH");
    setDateFrom(initialDates.from);
    setDateTo(initialDates.to);
    setWalletId("");
  };

  const retryAll = () => {
    void overviewQuery.refetch();
    void cashFlowQuery.refetch();
    void spendingQuery.refetch();
    void budgetQuery.refetch();
  };

  const openFromReports = (path: string) => {
    navigate(path, { state: { fromReports: true } });
  };

  const openTransactionsFromReports = (transactionTypeFilter?: TransactionType, categoryIdFilter?: string) => {
    const fromDate = overview?.period.from ? instantToBusinessDate(overview.period.from) : undefined;
    const toDate = overview?.period.to
      ? instantToBusinessDate(new Date(new Date(overview.period.to).getTime() - 1))
      : undefined;

    navigate("/transactions", {
      state: {
        fromReports: true,
        transactionTypeFilter,
        categoryIdFilter,
        walletIdFilter: walletId || undefined,
        dateFromFilter: fromDate,
        dateToFilter: toDate,
      },
    });
  };

  const periodLabel = overview
    ? `${formatDate(overview.period.from, { day: "2-digit", month: "short", year: "numeric" })} – ${formatDate(new Date(new Date(overview.period.to).getTime() - 1), { day: "2-digit", month: "short", year: "numeric" })}`
    : t(`report.period.${period.toLowerCase()}`);

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      {/* Header bar: The Hamburger Menu (☰) is placed globally in GlobalAppNavigation, replacing the back icon */}
      <Header
        title={t("home.overview") || t("report.header") || "Tổng quan"}
        showBackIcon
      />

      <IconGradients />
      <GuestModeBanner />

      {/* Main Content: Overview Dashboard (Brought directly from reports) */}
      <main className="mx-auto mt-2 flex w-full max-w-5xl flex-col gap-5 pb-[calc(var(--zaui-safe-area-inset-bottom,env(safe-area-inset-bottom,0px))+96px)]">
        {/* Hero Card */}
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-clay-info/25" />
          <div className="absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-clay-warning/15" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay bg-clay-info shadow-clay-raised">
                <ReportIcon size={29} />
              </div>
              <div className="min-w-0">
                <p className="font-nunito text-sm font-bold text-clay-on-primary/80">{t("report.hero.eyebrow")}</p>
                <h1 className="font-baloo text-2xl font-bold leading-tight text-clay-on-primary sm:text-3xl">{t("report.hero.title")}</h1>
                <p className="mt-1 font-nunito text-xs font-semibold text-clay-on-primary/80">{periodLabel}</p>
              </div>
            </div>
            {isRefreshing && (
              <span className="shrink-0 animate-pulse rounded-full bg-clay-on-primary/10 px-3 py-1 text-xs font-bold text-clay-on-primary">
                {t("report.syncing")}
              </span>
            )}
          </div>
        </Card>

        {/* Scope Tabs */}
        <div
          role="tablist"
          aria-label={t("sharedWallet.scope.allReports") || "Phạm vi dữ liệu"}
          className="grid grid-cols-3 gap-2 p-1.5 rounded-clay bg-clay-surface border border-clay-border/80 shadow-clay-pressed"
        >
          {(
            [
              { key: "ALL", label: t("sharedWallet.scope.allReports") },
              { key: "PERSONAL", label: t("sharedWallet.scope.personal") },
              { key: "SHARED", label: t("sharedWallet.scope.familyFund") },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={spendingScope === tab.key}
              onClick={() => setSpendingScope(tab.key)}
              className={`py-2 text-xs font-nunito font-bold rounded-clay-sm transition-[background-color,color,box-shadow] duration-200 cursor-pointer touch-manipulation ${
                spendingScope === tab.key
                  ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
                  : "text-clay-text-muted hover:text-clay-text"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Report Filters */}
        <ReportFilters
          period={period}
          dateFrom={dateFrom}
          dateTo={dateTo}
          walletId={walletId}
          wallets={wallets}
          isLoadingWallets={walletsQuery.isLoading}
          dateError={dateError}
          onPeriodChange={setPeriod}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
          onWalletChange={handleWalletChange}
          onReset={resetFilters}
        />

        {/* Currency Tabs */}
        {availableCurrencies.length > 1 && !walletId && (
          <div className="flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label={t("report.currencyTabs")}>
            {availableCurrencies.map((code) => (
              <Button
                key={code}
                role="tab"
                aria-selected={activeCurrency === code}
                variant={activeCurrency === code ? "primary" : "secondary"}
                shape="pill"
                className="shrink-0 px-5 py-2 text-sm"
                onClick={() => setActiveCurrency(code)}
              >
                {code}
              </Button>
            ))}
          </div>
        )}

        {!queryEnabled && (
          <Card className="py-8 text-center">
            <h2 className="clay-title-h3">{t("report.filters.waitingTitle")}</h2>
            <p className="clay-caption mt-1">{t("report.filters.waitingHint")}</p>
          </Card>
        )}

        {/* Overview Metrics Cards */}
        {queryEnabled && overviewQuery.isLoading && <ReportSectionSkeleton rows={4} />}
        {queryEnabled && overviewQuery.isError && <ReportErrorState onRetry={() => void overviewQuery.refetch()} />}
        {queryEnabled && overview && metric && (
          <OverviewMetrics
            metric={metric}
            wallets={currencyWallets}
            onOpenBalance={canReadWallets ? () => openFromReports("/wallets") : undefined}
            onOpenTransactions={canReadTransactions ? openTransactionsFromReports : undefined}
            onOpenWallet={canReadWallets ? (id) => openFromReports(`/wallets/${id}`) : undefined}
          />
        )}
        {queryEnabled && overview && !metric && <ReportEmptyState />}

        {/* Cash Flow Chart & Category Distribution */}
        {queryEnabled && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div>
              {cashFlowQuery.isLoading && <ReportSectionSkeleton />}
              {cashFlowQuery.isError && <ReportErrorState onRetry={() => void cashFlowQuery.refetch()} />}
              {cashFlow && activeCurrency && cashFlowTotal && cashFlowTotal.transactionCount > 0 && (
                <CashFlowChart
                  report={cashFlow}
                  currency={activeCurrency}
                  onOpenTransactions={canReadTransactions ? () => openTransactionsFromReports() : undefined}
                />
              )}
              {cashFlow && (!cashFlowTotal || cashFlowTotal.transactionCount === 0) && (
                <ReportEmptyState title={t("report.cashFlow.empty")} hint={t("report.cashFlow.emptyHint")} />
              )}
            </div>
            <div>
              {spendingQuery.isLoading && <ReportSectionSkeleton />}
              {spendingQuery.isError && <ReportErrorState onRetry={() => void spendingQuery.refetch()} />}
              {categoryData && categoryData.categories.length > 0 && (
                <CategoryDistribution
                  data={categoryData}
                  onOpenTransactions={canReadTransactions ? (categoryId) => openTransactionsFromReports("EXPENSE", categoryId) : undefined}
                />
              )}
              {spendingQuery.data && (!categoryData || categoryData.categories.length === 0) && (
                <ReportEmptyState title={t("report.categories.empty")} hint={t("report.categories.emptyHint")} />
              )}
            </div>
          </div>
        )}

        {/* Budget Performance & Saving Goals Analytics */}
        {queryEnabled && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              {budgetQuery.isLoading && <ReportSectionSkeleton />}
              {budgetQuery.isError && <ReportErrorState onRetry={() => void budgetQuery.refetch()} />}
              {budgetQuery.data && currencyBudgets.length > 0 && (
                <BudgetAnalytics
                  budgets={currencyBudgets}
                  currency={activeCurrency}
                  onOpenBudget={canReadBudgets ? (id) => openFromReports(`/budgets/${id}`) : undefined}
                />
              )}
              {budgetQuery.data && currencyBudgets.length === 0 && (
                <ReportEmptyState title={t("report.budgets.empty")} hint={t("report.budgets.emptyHint")} />
              )}
            </div>
            <div>
              {overviewQuery.isLoading && <ReportSectionSkeleton />}
              {overview && overview.savingGoals.totalGoals > 0 && (
                <SavingGoalsAnalytics
                  summary={overview.savingGoals}
                  currency={activeCurrency}
                  onOpenGoals={canReadSavingGoals ? () => openFromReports("/saving-goals") : undefined}
                />
              )}
              {overview && overview.savingGoals.totalGoals === 0 && (
                <ReportEmptyState title={t("report.goals.empty")} hint={t("report.goals.emptyHint")} />
              )}
            </div>
          </div>
        )}

        {/* AI Insights Preview */}
        {queryEnabled && activeCurrency && overview && (
          <AIInsightsPreview
            context={{
              period,
              dateFrom: overview.period.from,
              dateTo: overview.period.to,
              currency: activeCurrency,
              ...(walletId ? { walletId } : {}),
            }}
          />
        )}

        {queryEnabled && [overviewQuery, cashFlowQuery, spendingQuery, budgetQuery].every((query) => query.isError) && (
          <Button variant="secondary" fullWidth onClick={retryAll}>{t("report.retryAll")}</Button>
        )}
      </main>

      {/* Radial Floating Action Button (Speed Dial: Chi tiêu, Quét bill, Thu nhập) */}
      <RadialFloatingButton />
    </Page>
  );
}

export default HomePage;
