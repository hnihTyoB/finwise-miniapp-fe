import React from "react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { SpendingCategoryCurrency } from "@/types/report";

interface CategoryDistributionProps {
  data: SpendingCategoryCurrency;
  onOpenTransactions?: (categoryId?: string) => void;
}

const chartColors = [
  "rgb(var(--color-clay-expense))",
  "rgb(var(--color-clay-warning))",
  "rgb(var(--color-clay-primary))",
  "rgb(var(--color-clay-info))",
  "rgb(var(--color-clay-income))",
  "rgb(var(--color-clay-text-muted))",
];

export const CategoryDistribution: React.FC<CategoryDistributionProps> = ({ data, onOpenTransactions }) => {
  const { t, formatCurrency, formatNumber } = useI18n();
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercentage = 0;

  return (
    <Card
      hoverable={Boolean(onOpenTransactions)}
      className="p-5 focus:outline-none focus:ring-2 focus:ring-clay-primary/30"
      role={onOpenTransactions ? "button" : undefined}
      tabIndex={onOpenTransactions ? 0 : undefined}
      aria-label={onOpenTransactions ? `${t("report.categories.title")}. ${t("common.viewDetails")}` : undefined}
      onClick={onOpenTransactions ? () => onOpenTransactions() : undefined}
      onKeyDown={onOpenTransactions ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenTransactions();
        }
      } : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="clay-title-h2">{t("report.categories.title")}</h2>
          <p className="clay-caption">{t("report.categories.subtitle")}</p>
        </div>
        {onOpenTransactions && <ChevronRightIcon size={18} aria-hidden="true" />}
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-[160px_1fr]">
        <div className="relative mx-auto h-40 w-40">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={t("report.categories.chartAria", { currency: data.currency })}>
            <circle cx="60" cy="60" r={radius} fill="none" stroke="rgb(var(--color-clay-bg))" strokeWidth="18" />
            {data.categories.slice(0, chartColors.length).map((item, index) => {
              const percentage = Math.max(0, Number(item.percentage) || 0);
              const offset = -(cumulativePercentage / 100) * circumference;
              cumulativePercentage += percentage;
              return (
                <circle
                  key={item.category.id}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={chartColors[index]}
                  strokeWidth="18"
                  strokeDasharray={`${(percentage / 100) * circumference} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="clay-caption">{t("report.categories.total")}</span>
            <span className="max-w-[110px] break-words font-baloo text-sm font-bold text-clay-text">{formatCurrency(Number(data.totalExpense), data.currency)}</span>
            <span className="text-[10px] font-semibold text-clay-text-muted">{t("report.categories.transactionCount", { count: data.transactionCount })}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {data.categories.slice(0, chartColors.length).map((item, index) => (
            <div
              key={item.category.id}
              className={`flex items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed transition-all duration-200 ${
                onOpenTransactions ? "cursor-pointer hover:bg-clay-surface active:scale-[0.99]" : ""
              }`}
              onClick={onOpenTransactions ? (e) => {
                e.stopPropagation();
                onOpenTransactions(item.category.id);
              } : undefined}
            >
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index] }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-nunito text-sm font-bold text-clay-text">{getCategoryDisplayName(item.category, t)}</p>
                <p className="clay-caption">{t("report.categories.itemTransactions", { count: item.transactionCount })}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-baloo text-sm font-bold text-clay-text">{formatNumber(Number(item.percentage), { maximumFractionDigits: 1 })}%</p>
                <p className="text-[10px] font-semibold text-clay-text-muted">{formatCurrency(Number(item.amount), data.currency)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
