import React from "react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { CashFlowReport } from "@/types/report";

interface CashFlowChartProps {
  report: CashFlowReport;
  currency: string;
  onOpenTransactions?: () => void;
}

const safeNumber = (value?: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const CashFlowChart: React.FC<CashFlowChartProps> = ({ report, currency, onOpenTransactions }) => {
  const { t, formatCurrency, formatDate, formatNumber } = useI18n();
  const width = 360;
  const height = 190;
  const padding = { left: 54, right: 12, top: 18, bottom: 28 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const points = report.series.map((bucket) => {
    const metric = bucket.metricsByCurrency.find((item) => item.currency === currency);
    return {
      from: bucket.from,
      income: safeNumber(metric?.income),
      expense: safeNumber(metric?.expense),
      net: safeNumber(metric?.netCashFlow),
    };
  });
  const chartValues = points.reduce<number[]>((values, point) => [...values, point.income, point.expense], []);
  const maxValue = Math.max(1, ...chartValues);
  const xAt = (index: number) => padding.left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yAt = (value: number) => padding.top + plotHeight - (value / maxValue) * plotHeight;
  const toPath = (key: "income" | "expense") => points.map((point, index) => `${index === 0 ? "M" : "L"}${xAt(index).toFixed(2)},${yAt(point[key]).toFixed(2)}`).join(" ");
  const total = report.totalsByCurrency.find((item) => item.currency === currency);
  const latest = points.length > 0 ? points[points.length - 1].expense : 0;
  const previous = points.length > 1 ? points[points.length - 2].expense : 0;
  const expenseTrend = previous > 0 ? ((latest - previous) / previous) * 100 : null;
  const labelIndexes = Array.from(new Set([0, Math.floor((points.length - 1) / 2), Math.max(0, points.length - 1)]));
  const compactMoney = (value: number) => formatCurrency(value, currency);
  const compactAxisValue = (value: number) => formatNumber(value, {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  return (
    <Card
      hoverable={Boolean(onOpenTransactions)}
      className="overflow-hidden p-5 focus:outline-none focus:ring-2 focus:ring-clay-primary/30"
      role={onOpenTransactions ? "button" : undefined}
      tabIndex={onOpenTransactions ? 0 : undefined}
      aria-label={onOpenTransactions ? `${t("report.cashFlow.title")}. ${t("common.viewDetails")}` : undefined}
      onClick={onOpenTransactions}
      onKeyDown={onOpenTransactions ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenTransactions();
        }
      } : undefined}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="clay-title-h2">{t("report.cashFlow.title")}</h2>
          <p className="clay-caption">{t("report.cashFlow.subtitle")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {expenseTrend !== null && (
            <span className={`rounded-full px-3 py-1 font-nunito text-xs font-bold ${expenseTrend > 0 ? "bg-clay-expense/15 text-clay-expense" : "bg-clay-income/15 text-clay-income"}`}>
              {t("report.cashFlow.expenseTrend", { value: `${expenseTrend > 0 ? "+" : ""}${formatNumber(expenseTrend, { maximumFractionDigits: 1 })}%` })}
            </span>
          )}
          {onOpenTransactions && <ChevronRightIcon size={18} aria-hidden="true" />}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold">
        <span className="flex items-center gap-2 text-clay-text-muted"><span className="h-2.5 w-2.5 rounded-full bg-clay-income" />{t("report.cashFlow.income")}</span>
        <span className="flex items-center gap-2 text-clay-text-muted"><span className="h-2.5 w-2.5 rounded-full bg-clay-expense" />{t("report.cashFlow.expense")}</span>
        <span className="ml-auto text-clay-text">{t("report.cashFlow.net")}: {compactMoney(safeNumber(total?.netCashFlow))}</span>
      </div>

      <div className="mt-3 rounded-clay bg-clay-bg p-2 shadow-clay-pressed">
        <p className="mb-1 px-1 font-nunito text-[11px] font-bold text-clay-text-muted">
          {t("report.cashFlow.verticalAxis", { currency })}
        </p>
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={t("report.cashFlow.chartAria", { currency })}>
          {[0, 0.5, 1].map((ratio) => {
            const y = padding.top + plotHeight * ratio;
            const value = maxValue * (1 - ratio);
            return (
              <g key={ratio}>
                <text x={padding.left - 7} y={y + 3} textAnchor="end" fill="rgb(var(--color-clay-text-muted))" fontSize="9" fontFamily="Nunito">
                  {compactAxisValue(value)}
                </text>
                <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="rgb(var(--color-clay-border))" strokeWidth="1" strokeDasharray="4 5" />
              </g>
            );
          })}
          {points.length > 0 && (
            <>
              <path d={toPath("income")} fill="none" stroke="rgb(var(--color-clay-income))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <path d={toPath("expense")} fill="none" stroke="rgb(var(--color-clay-expense))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              {points.map((point, index) => (
                <g key={point.from}>
                  <circle cx={xAt(index)} cy={yAt(point.income)} r="3.5" fill="rgb(var(--color-clay-income))" stroke="rgb(var(--color-clay-highlight))" strokeWidth="2" />
                  <circle cx={xAt(index)} cy={yAt(point.expense)} r="3.5" fill="rgb(var(--color-clay-expense))" stroke="rgb(var(--color-clay-highlight))" strokeWidth="2" />
                </g>
              ))}
              {labelIndexes.map((index) => (
                <text key={index} x={xAt(index)} y={height - 7} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"} fill="rgb(var(--color-clay-text-muted))" fontSize="10" fontFamily="Nunito">
                  {formatDate(points[index].from, report.granularity === "HOUR" ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "short" })}
                </text>
              ))}
            </>
          )}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-clay-sm bg-clay-income/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalIncome")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">{compactMoney(safeNumber(total?.income))}</p>
        </div>
        <div className="rounded-clay-sm bg-clay-expense/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalExpense")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">{compactMoney(safeNumber(total?.expense))}</p>
        </div>
        <div className="rounded-clay-sm bg-clay-primary/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalNet")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">{compactMoney(safeNumber(total?.netCashFlow))}</p>
        </div>
      </div>
    </Card>
  );
};
