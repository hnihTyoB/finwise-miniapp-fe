import React, { useState } from "react";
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
  const { locale, t, formatCurrency, formatDate, formatNumber } = useI18n();
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);

  const isVi = !locale || locale.startsWith("vi");
  const preset = report.period.preset;

  const width = 360;
  const height = 200;
  const padding = { left: 20, right: 20, top: 24, bottom: 28 };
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

  const toPath = (key: "income" | "expense") =>
    points.map((point, index) => `${index === 0 ? "M" : "L"}${xAt(index).toFixed(2)},${yAt(point[key]).toFixed(2)}`).join(" ");

  const total = report.totalsByCurrency.find((item) => item.currency === currency);
  const latest = points.length > 0 ? points[points.length - 1].expense : 0;
  const previous = points.length > 1 ? points[points.length - 2].expense : 0;
  const expenseTrend = previous > 0 ? ((latest - previous) / previous) * 100 : null;

  const compactMoney = (value: number) => formatCurrency(value, currency);
  const compactAxisValue = (value: number) =>
    formatNumber(value, {
      notation: "compact",
      maximumFractionDigits: 1,
    });

  // Weekday and month label helpers
  const getWeekLabel = (dateStr: string, index: number) => {
    const date = new Date(dateStr);
    const day = (date.getUTCDay() + 6) % 7;
    const viDays = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"];
    const enDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return isVi ? viDays[day] ?? viDays[index % 7] : enDays[day] ?? enDays[index % 7];
  };

  const getYearLabel = (dateStr: string, index: number) => {
    const date = new Date(dateStr);
    const month = date.getUTCMonth();
    const viMonths = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];
    const enMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return isVi ? viMonths[month] ?? viMonths[index % 12] : enMonths[month] ?? enMonths[index % 12];
  };

  const getAxisLabels = (): Array<{ index: number; text: string }> => {
    if (preset === "WEEK" && points.length === 7) {
      return points.map((p, i) => ({ index: i, text: getWeekLabel(p.from, i) }));
    }
    if (preset === "YEAR" && points.length === 12) {
      return points.map((p, i) => ({ index: i, text: getYearLabel(p.from, i) }));
    }
    if (preset === "MONTH") {
      const step = 5;
      const indices: number[] = [];
      for (let i = 0; i < points.length; i += step) {
        indices.push(i);
      }
      if (indices[indices.length - 1] !== points.length - 1) {
        indices.push(points.length - 1);
      }
      return indices.map((i) => ({
        index: i,
        text: formatDate(points[i].from, { day: "2-digit", month: "2-digit" }),
      }));
    }
    const indices =
      points.length <= 7
        ? points.map((_, i) => i)
        : Array.from(new Set([0, Math.floor((points.length - 1) / 2), Math.max(0, points.length - 1)]));
    return indices.map((i) => ({
      index: i,
      text: formatDate(
        points[i].from,
        report.granularity === "HOUR" ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "short" },
      ),
    }));
  };

  const axisLabels = getAxisLabels();
  const labelFontSize = preset === "YEAR" ? "8" : "9";
  const amountFontSize = points.length > 7 ? "7.5" : "8.5";

  // Pre-calculate label positioning and collision resolution
  let lastLabeledIncomeX = -999;
  let lastLabeledExpenseX = -999;

  const pointLabels = points.map((point, index) => {
    const x = xAt(index);
    const yIncome = yAt(point.income);
    const yExpense = yAt(point.expense);

    let showIncome = point.income > 0;
    let showExpense = point.expense > 0;

    // For dense charts (> 12 points like MONTH), avoid horizontal text overlapping
    if (points.length > 12) {
      if (showIncome) {
        if (x - lastLabeledIncomeX < 24 && index !== activePointIndex) {
          showIncome = false;
        } else {
          lastLabeledIncomeX = x;
        }
      }
      if (showExpense) {
        if (x - lastLabeledExpenseX < 24 && index !== activePointIndex) {
          showExpense = false;
        } else {
          lastLabeledExpenseX = x;
        }
      }
    }

    let incomeLabelY = yIncome - 8;
    let expenseLabelY = yExpense - 8;

    if (showIncome && showExpense) {
      if (Math.abs(yIncome - yExpense) < 16) {
        if (yIncome <= yExpense) {
          incomeLabelY = yIncome - 8;
          expenseLabelY = yExpense + 13;
        } else {
          expenseLabelY = yExpense - 8;
          incomeLabelY = yIncome + 13;
        }
      }
    }

    // Ensure labels do not clip past top border
    if (incomeLabelY < 12) incomeLabelY = yIncome + 13;
    if (expenseLabelY < 12) expenseLabelY = yExpense + 13;

    return {
      x,
      yIncome,
      yExpense,
      showIncome,
      showExpense,
      incomeLabelY,
      expenseLabelY,
      incomeText: compactAxisValue(point.income),
      expenseText: compactAxisValue(point.expense),
    };
  });

  const activePoint = activePointIndex !== null ? points[activePointIndex] : null;
  const activeLabel =
    activePointIndex !== null && activePoint
      ? preset === "WEEK"
        ? getWeekLabel(activePoint.from, activePointIndex)
        : preset === "YEAR"
          ? getYearLabel(activePoint.from, activePointIndex)
          : formatDate(activePoint.from, { day: "2-digit", month: "2-digit", year: "numeric" })
      : null;

  return (
    <Card
      hoverable={Boolean(onOpenTransactions)}
      className="overflow-hidden p-5 focus:outline-none focus:ring-2 focus:ring-clay-primary/30"
      role={onOpenTransactions ? "button" : undefined}
      tabIndex={onOpenTransactions ? 0 : undefined}
      aria-label={onOpenTransactions ? `${t("report.cashFlow.title")}. ${t("common.viewDetails")}` : undefined}
      onClick={onOpenTransactions}
      onKeyDown={
        onOpenTransactions
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpenTransactions();
              }
            }
          : undefined
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="clay-title-h2">{t("report.cashFlow.title")}</h2>
          <p className="clay-caption">{t("report.cashFlow.subtitle")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {expenseTrend !== null && (
            <span
              className={`rounded-full px-3 py-1 font-nunito text-xs font-bold ${
                expenseTrend > 0 ? "bg-clay-expense/15 text-clay-expense" : "bg-clay-income/15 text-clay-income"
              }`}
            >
              {t("report.cashFlow.expenseTrend", {
                value: `${expenseTrend > 0 ? "+" : ""}${formatNumber(expenseTrend, { maximumFractionDigits: 1 })}%`,
              })}
            </span>
          )}
          {onOpenTransactions && <ChevronRightIcon size={18} aria-hidden="true" />}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold">
        <span className="flex items-center gap-2 text-clay-text-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-clay-income" />
          {t("report.cashFlow.income")}
        </span>
        <span className="flex items-center gap-2 text-clay-text-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-clay-expense" />
          {t("report.cashFlow.expense")}
        </span>
      </div>

      {activePoint && (
        <div
          className="mt-2 flex items-center justify-between rounded-clay-sm bg-clay-surface px-3 py-1.5 text-xs shadow-clay-pressed animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="font-nunito font-bold text-clay-text">{activeLabel}</span>
          <div className="flex items-center gap-3">
            <span className="font-baloo font-bold text-clay-income">+{compactMoney(activePoint.income)}</span>
            <span className="font-baloo font-bold text-clay-expense">-{compactMoney(activePoint.expense)}</span>
          </div>
        </div>
      )}

      <div className="mt-3 rounded-clay bg-clay-bg p-2 shadow-clay-pressed">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={t("report.cashFlow.chartAria", { currency })}
        >
          {/* Subtle horizontal reference grid lines */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padding.top + plotHeight * ratio;
            return (
              <line
                key={ratio}
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="rgb(var(--color-clay-border))"
                strokeWidth="1"
                strokeDasharray="4 5"
              />
            );
          })}

          {/* Active point vertical cursor highlight */}
          {activePointIndex !== null && (
            <line
              x1={xAt(activePointIndex)}
              x2={xAt(activePointIndex)}
              y1={padding.top}
              y2={padding.top + plotHeight}
              stroke="rgb(var(--color-clay-primary))"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          {points.length > 0 && (
            <>
              {/* Income path */}
              <path
                d={toPath("income")}
                fill="none"
                stroke="rgb(var(--color-clay-income))"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Expense path */}
              <path
                d={toPath("expense")}
                fill="none"
                stroke="rgb(var(--color-clay-expense))"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data circles */}
              {points.map((point, index) => {
                const isActive = activePointIndex === index;
                return (
                  <g
                    key={point.from}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePointIndex((prev) => (prev === index ? null : index));
                    }}
                  >
                    <circle
                      cx={xAt(index)}
                      cy={yAt(point.income)}
                      r={isActive ? 5 : 3.5}
                      fill="rgb(var(--color-clay-income))"
                      stroke="rgb(var(--color-clay-highlight))"
                      strokeWidth={isActive ? 2.5 : 2}
                    />
                    <circle
                      cx={xAt(index)}
                      cy={yAt(point.expense)}
                      r={isActive ? 5 : 3.5}
                      fill="rgb(var(--color-clay-expense))"
                      stroke="rgb(var(--color-clay-highlight))"
                      strokeWidth={isActive ? 2.5 : 2}
                    />
                  </g>
                );
              })}

              {/* Amount labels directly on the lines */}
              {pointLabels.map((item, index) => (
                <g key={`lbl-${points[index].from}`} pointerEvents="none">
                  {item.showIncome && (
                    <text
                      x={item.x}
                      y={item.incomeLabelY}
                      textAnchor="middle"
                      fontSize={amountFontSize}
                      fontFamily="Nunito, sans-serif"
                      fontWeight="800"
                      fill="rgb(var(--color-clay-income))"
                      stroke="rgb(var(--color-clay-bg))"
                      strokeWidth="2.5"
                      style={{ paintOrder: "stroke fill" }}
                    >
                      {item.incomeText}
                    </text>
                  )}
                  {item.showExpense && (
                    <text
                      x={item.x}
                      y={item.expenseLabelY}
                      textAnchor="middle"
                      fontSize={amountFontSize}
                      fontFamily="Nunito, sans-serif"
                      fontWeight="800"
                      fill="rgb(var(--color-clay-expense))"
                      stroke="rgb(var(--color-clay-bg))"
                      strokeWidth="2.5"
                      style={{ paintOrder: "stroke fill" }}
                    >
                      {item.expenseText}
                    </text>
                  )}
                </g>
              ))}

              {/* X-axis labels */}
              {axisLabels.map(({ index, text }) => (
                <text
                  key={`axis-${index}`}
                  x={xAt(index)}
                  y={height - 8}
                  textAnchor="middle"
                  fill={activePointIndex === index ? "rgb(var(--color-clay-primary))" : "rgb(var(--color-clay-text-muted))"}
                  fontSize={labelFontSize}
                  fontFamily="Nunito, sans-serif"
                  fontWeight={activePointIndex === index ? "bold" : "600"}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePointIndex((prev) => (prev === index ? null : index));
                  }}
                >
                  {text}
                </text>
              ))}
            </>
          )}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-clay-sm bg-clay-income/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalIncome")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">
            {compactMoney(safeNumber(total?.income))}
          </p>
        </div>
        <div className="rounded-clay-sm bg-clay-expense/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalExpense")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">
            {compactMoney(safeNumber(total?.expense))}
          </p>
        </div>
        <div className="rounded-clay-sm bg-clay-primary/10 p-3 text-center">
          <p className="clay-caption">{t("report.cashFlow.totalNet")}</p>
          <p className="mt-1 break-words font-baloo text-sm font-bold text-clay-text">
            {compactMoney(safeNumber(total?.netCashFlow))}
          </p>
        </div>
      </div>
    </Card>
  );
};

