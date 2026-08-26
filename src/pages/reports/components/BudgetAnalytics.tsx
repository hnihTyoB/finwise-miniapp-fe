import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useI18n } from "@/i18n";
import { BudgetPerformanceItem, BudgetPerformanceStatus } from "@/types/report";

interface BudgetAnalyticsProps {
  budgets: BudgetPerformanceItem[];
  currency: string;
  onOpenBudget?: (id: string) => void;
}

const statusType: Record<BudgetPerformanceStatus, "income" | "warning" | "expense"> = {
  ON_TRACK: "income",
  NEAR_LIMIT: "warning",
  EXCEEDED: "expense",
};

export const BudgetAnalytics: React.FC<BudgetAnalyticsProps> = ({ budgets, currency, onOpenBudget }) => {
  const { t, formatCurrency, formatNumber } = useI18n();
  const sortedBudgets = [...budgets]
    .filter((budget) => budget.currency === currency)
    .sort((left, right) => Number(right.usagePercentage) - Number(left.usagePercentage));

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="clay-title-h2">{t("report.budgets.title")}</h2>
          <p className="clay-caption">{t("report.budgets.subtitle")}</p>
        </div>
        <span className="rounded-full bg-clay-warning/15 px-3 py-1 font-nunito text-xs font-bold text-clay-text">
          {t("report.budgets.count", { count: sortedBudgets.length })}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        {sortedBudgets.slice(0, 5).map((budget) => {
          const usage = Number(budget.usagePercentage) || 0;
          return (
            <button
              key={budget.id}
              type="button"
              disabled={!onOpenBudget}
              onClick={() => onOpenBudget?.(budget.id)}
              className="w-full rounded-clay bg-clay-bg p-4 text-left shadow-clay-pressed transition-all duration-200 ease-in-out enabled:hover:-translate-y-0.5 enabled:hover:shadow-clay-raised enabled:focus:outline-none enabled:focus:ring-2 enabled:focus:ring-clay-primary/30 disabled:cursor-default"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-nunito text-sm font-bold text-clay-text">{budget.name}</p>
                  <p className="clay-caption">{formatCurrency(Number(budget.spentAmount), currency)} / {formatCurrency(Number(budget.budgetAmount), currency)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge type={statusType[budget.status]}>
                    {t(`report.budgets.status.${budget.status.toLowerCase()}`)}
                  </Badge>
                  {onOpenBudget && <ChevronRightIcon size={15} aria-hidden="true" />}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <ProgressBar value={usage} type={statusType[budget.status]} className="flex-1" />
                <span className="w-12 text-right font-baloo text-sm font-bold text-clay-text">{formatNumber(usage, { maximumFractionDigits: 0 })}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
};
