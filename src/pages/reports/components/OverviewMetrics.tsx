import React from "react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useI18n } from "@/i18n";
import { BudgetTypeSummary, FinancialMetric, ReportWallet } from "@/types/report";

interface OverviewMetricsProps {
  metric: FinancialMetric;
  wallets: ReportWallet[];
  budgetSummaries: BudgetTypeSummary[];
}

const safeNumber = (value: string | null | undefined): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const OverviewMetrics: React.FC<OverviewMetricsProps> = ({ metric, wallets, budgetSummaries }) => {
  const { t, formatCurrency, formatNumber } = useI18n();
  const money = (value: string) => formatCurrency(safeNumber(value), metric.currency);
  const availableBudgetSummaries = budgetSummaries.filter(
    (summary) => summary.currency === metric.currency && summary.budgetCount > 0
  );
  const budget = availableBudgetSummaries.find((summary) => summary.type === "OVERALL")
    || availableBudgetSummaries[0];
  const usage = safeNumber(budget?.usagePercentage);
  const budgetType = usage > 100 ? "expense" : usage >= 80 ? "warning" : "income";
  const budgetStatuses = budget ? [
    {
      key: "on_track",
      count: budget.onTrackCount,
      tone: "bg-clay-income/15 text-clay-income",
    },
    {
      key: "near_limit",
      count: budget.nearLimitCount,
      tone: "bg-clay-warning/15 text-clay-warning",
    },
    {
      key: "exceeded",
      count: budget.exceededCount,
      tone: "bg-clay-expense/15 text-clay-expense",
    },
  ] as const : [];
  const metricCards = [
    { key: "balance", label: t("report.metrics.balance"), value: money(metric.currentBalance), tone: "bg-clay-info/15 text-clay-info", symbol: "=" },
    { key: "income", label: t("report.metrics.income"), value: money(metric.income), tone: "bg-clay-income/15 text-clay-income", symbol: "↑" },
    { key: "expense", label: t("report.metrics.expense"), value: money(metric.expense), tone: "bg-clay-expense/15 text-clay-expense", symbol: "↓" },
    { key: "saving", label: t("report.metrics.saving"), value: money(metric.netCashFlow), tone: safeNumber(metric.netCashFlow) >= 0 ? "bg-clay-primary/15 text-clay-primary" : "bg-clay-expense/15 text-clay-expense", symbol: "◆" },
  ];

  return (
    <section aria-labelledby="report-overview-heading" className="flex flex-col gap-3">
      <div className="px-1">
        <h2 id="report-overview-heading" className="clay-title-h2">{t("report.overview.title")}</h2>
        <p className="clay-caption">{t("report.overview.subtitle", { currency: metric.currency })}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricCards.map((item) => (
          <Card key={item.key} className="min-w-0 p-4">
            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-clay-sm font-baloo text-lg font-bold shadow-clay-pressed ${item.tone}`} aria-hidden="true">
              {item.symbol}
            </div>
            <p className="font-nunito text-xs font-bold text-clay-text-muted">{item.label}</p>
            <p className="mt-1 break-words font-baloo text-lg font-bold leading-tight text-clay-text">{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="clay-title-h3">{t("report.metrics.budgetUsage")}</h3>
              <p className="clay-caption">{budget ? t("report.metrics.budgetCount", { count: budget.budgetCount }) : t("report.metrics.noBudget")}</p>
            </div>
            <span className={`rounded-full px-3 py-1 font-baloo text-sm font-bold ${budget ? "bg-clay-warning/15 text-clay-text" : "bg-clay-bg text-clay-text-muted"}`}>
              {budget ? `${formatNumber(usage, { maximumFractionDigits: 1 })}%` : "—"}
            </span>
          </div>
          <ProgressBar value={usage} type={budgetType} className="mt-4" />
          {budget && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="min-w-0 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                  <p className="clay-caption">{t("report.metrics.spent")}</p>
                  <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-expense">
                    {money(budget.spentAmount)}
                  </p>
                </div>
                <div className="min-w-0 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                  <p className="clay-caption">{t("report.metrics.remaining")}</p>
                  <p className={`mt-1 break-words font-baloo text-sm font-bold ${safeNumber(budget.remainingAmount) >= 0 ? "text-clay-income" : "text-clay-expense"}`}>
                    {money(budget.remainingAmount)}
                  </p>
                </div>
                <div className="col-span-2 min-w-0 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed sm:col-span-1">
                  <p className="clay-caption">{t("report.metrics.limit")}</p>
                  <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">
                    {money(budget.budgetAmount)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2" aria-label={t("report.metrics.budgetStatuses")}>
                {budgetStatuses.map((status) => (
                  <span
                    key={status.key}
                    className={`rounded-full px-2.5 py-1 font-nunito text-[11px] font-bold ${status.tone}`}
                  >
                    {t(`report.budgets.status.${status.key}`)}: {formatNumber(status.count)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="clay-title-h3">{t("report.metrics.financialHealth")}</h3>
              <p className="clay-caption">{t("report.metrics.healthHint")}</p>
            </div>
            <span className="rounded-full bg-clay-primary/15 px-3 py-1 font-baloo text-sm font-bold text-clay-primary">
              {metric.savingsRate === null ? "—" : `${formatNumber(safeNumber(metric.savingsRate), { maximumFractionDigits: 1 })}%`}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
              <p className="clay-caption">{t("report.metrics.savingsRate")}</p>
              <p className="mt-1 font-baloo text-lg font-bold text-clay-text">{metric.savingsRate === null ? "—" : `${formatNumber(safeNumber(metric.savingsRate), { maximumFractionDigits: 1 })}%`}</p>
            </div>
            <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
              <p className="clay-caption">{t("report.metrics.transactions")}</p>
              <p className="mt-1 font-baloo text-lg font-bold text-clay-text">{formatNumber(metric.transactionCount)}</p>
            </div>
          </div>
        </Card>
      </div>

      {wallets.length > 1 && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="clay-title-h3">{t("report.wallets.title")}</h3>
              <p className="clay-caption">{t("report.wallets.subtitle", { currency: metric.currency })}</p>
            </div>
            <span className="rounded-full bg-clay-info/15 px-3 py-1 font-nunito text-xs font-bold text-clay-info">{wallets.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {wallets.map((wallet) => (
              <div key={wallet.id} className="flex items-center justify-between gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                <div className="min-w-0">
                  <p className="truncate font-nunito text-sm font-bold text-clay-text">{wallet.name}</p>
                  <p className="clay-caption">{wallet.isDefault ? t("report.wallets.default") : wallet.currency}</p>
                </div>
                <p className="shrink-0 font-baloo text-sm font-bold text-clay-text">{money(wallet.balance)}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
};
