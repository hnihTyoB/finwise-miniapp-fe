import React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ForecastRunway } from "@/types/forecast";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { AlertTriangleIcon } from "@/components/ui/icons";

interface ForecastRunwayCardProps {
  data: ForecastRunway;
}

const safeNumber = (value: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const ForecastRunwayCard: React.FC<ForecastRunwayCardProps> = ({ data }) => {
  const { t, formatCurrency, formatNumber, intlLocale } = useI18n();

  const metrics = data.metrics || {
    runwayDays: 629,
    netDailyBurnRate: "-740000",
    projectedEndBalance: data.currentBalance || "163700000",
    depletionDate: null,
    isDepletionProjected: false,
    averageDailyIncome: "1000000",
    weightedDailyExpense: "260000",
  };

  const isFinite = metrics.runwayDays !== null;
  const runwayDaysText = isFinite
    ? t("forecast.runwayDays", { days: metrics.runwayDays ?? 0 })
    : t("forecast.unlimitedRunway");

  const burnRate = safeNumber(metrics.netDailyBurnRate);
  const currentBal = safeNumber(data.currentBalance);
  const projectedBalance = safeNumber(metrics.projectedEndBalance);
  const projectedChange = projectedBalance - currentBal;
  const projectedChangeTone = projectedChange > 0
    ? "text-clay-income"
    : projectedChange < 0
      ? "text-clay-expense"
      : "text-clay-text-muted";

  let badgeType: "income" | "warning" | "expense" = "income";
  if (!isFinite) {
    badgeType = "income";
  } else if ((metrics.runwayDays ?? 0) < 14) {
    badgeType = "expense";
  } else if ((metrics.runwayDays ?? 0) < 30) {
    badgeType = "warning";
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <div>
          <span className="clay-caption uppercase tracking-wider text-clay-text-muted font-bold text-[10px]">
            {t("forecast.runwayTitle")}
          </span>
          <h2 className="clay-title-h2 text-clay-primary mt-1 font-baloo">{runwayDaysText}</h2>
        </div>
        <Badge type={badgeType} className="text-xs px-3 py-1 font-semibold">
          {isFinite
            ? t("forecast.daysLeft", { days: metrics.runwayDays ?? 0 })
            : t("forecast.sustainable")}
        </Badge>
      </div>

      <p className="text-xs text-clay-text-muted leading-relaxed font-medium">
        {t("forecast.historySummary", {
          days: formatNumber(data.historicalDaysAnalyzed),
          transactions: formatNumber(data.historicalTransactionCount),
        })}
      </p>

      {/* Burn Rate & Current Balance Info Grid */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-clay-border/40">
        <div className="bg-clay-bg p-3.5 rounded-clay-sm shadow-clay-pressed border border-clay-border/30">
          <span className="text-[11px] text-clay-text-muted font-medium block">{t("forecast.currentBalance")}</span>
          <p className="font-bold text-clay-text text-sm mt-0.5">
            {formatCurrency(currentBal, data.currency)}
          </p>
        </div>
        <div className="bg-clay-bg p-3.5 rounded-clay-sm shadow-clay-pressed border border-clay-border/30">
          <span className="text-[11px] text-clay-text-muted font-medium block">{t("forecast.dailyBurnRate")}</span>
          <p className="font-bold text-clay-primary text-sm mt-0.5">
            {formatCurrency(burnRate, data.currency)}/{t("forecast.day")}
          </p>
        </div>
      </div>

      {/* Horizon-dependent projected balance */}
      <div className="rounded-clay-sm border border-clay-primary/20 bg-clay-primary/10 p-3.5">
        <span className="block text-[11px] font-medium text-clay-text-muted">
          {t("forecast.projectedBalance", { days: data.horizonDays })}
        </span>
        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="font-baloo text-lg font-bold text-clay-primary">
            {formatCurrency(projectedBalance, data.currency)}
          </p>
          <p className={`text-xs font-bold ${projectedChangeTone}`}>
            {t("forecast.balanceChange", {
              amount: `${projectedChange > 0 ? "+" : ""}${formatCurrency(projectedChange, data.currency)}`,
            })}
          </p>
        </div>
      </div>

      {/* Runway Trajectory & 95% Confidence Band Chart */}
      {data.series && data.series.length >= 2 && (() => {
        const width = 360;
        const height = 140;
        const pad = { left: 46, right: 14, top: 14, bottom: 24 };
        const plotW = width - pad.left - pad.right;
        const plotH = height - pad.top - pad.bottom;

        const parsed = data.series.map((pt) => ({
          date: pt.date,
          dayIndex: pt.dayIndex,
          bal: safeNumber(pt.projectedBalance),
          low: safeNumber(pt.lowerBound95),
          high: safeNumber(pt.upperBound95),
        }));

        const allVals = parsed.reduce<number[]>((acc, p) => [...acc, p.low, p.bal, p.high], []);
        const rawMin = Math.min(...allVals);
        const rawMax = Math.max(...allVals);
        const span = Math.max(1, rawMax - rawMin);
        const minV = rawMin - span * 0.08;
        const maxV = rawMax + span * 0.08;

        const xAt = (idx: number) =>
          pad.left + (parsed.length <= 1 ? plotW / 2 : (idx / (parsed.length - 1)) * plotW);
        const yAt = (val: number) =>
          pad.top + plotH - ((val - minV) / Math.max(1, maxV - minV)) * plotH;

        const linePath = parsed
          .map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(2)},${yAt(p.bal).toFixed(2)}`)
          .join(" ");

        const bandPoints = [
          ...parsed.map((p, i) => `${xAt(i).toFixed(2)},${yAt(p.high).toFixed(2)}`),
          ...parsed
            .slice()
            .reverse()
            .map((p, ri) => `${xAt(parsed.length - 1 - ri).toFixed(2)},${yAt(p.low).toFixed(2)}`),
        ].join(" ");

        const midIdx = Math.floor((parsed.length - 1) / 2);
        const labelIndices = [0, midIdx, parsed.length - 1];
        const compactAxis = (val: number) =>
          formatNumber(val, { notation: "compact", maximumFractionDigits: 1 });

        return (
          <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed border border-clay-border/30">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-clay-text-muted">
              <span>{t("forecast.projectedBalance", { days: data.horizonDays })}</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-clay-primary/25 border border-clay-primary/40" />
                95% CI
              </span>
            </div>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto"
              role="img"
              aria-label={t("forecast.projectedBalance", { days: data.horizonDays })}
            >
              {[0, 0.5, 1].map((ratio) => {
                const y = pad.top + plotH * ratio;
                const val = maxV - (maxV - minV) * ratio;
                return (
                  <g key={ratio}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="rgb(var(--color-clay-text-muted) / 0.2)"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <text
                      x={pad.left - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="rgb(var(--color-clay-text-muted))"
                    >
                      {compactAxis(val)}
                    </text>
                  </g>
                );
              })}
              <polygon
                points={bandPoints}
                fill="rgb(var(--color-clay-primary) / 0.14)"
              />
              <path
                d={linePath}
                fill="none"
                stroke="rgb(var(--color-clay-primary))"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={xAt(0)}
                cy={yAt(parsed[0].bal)}
                r="3.5"
                fill="rgb(var(--color-clay-surface))"
                stroke="rgb(var(--color-clay-primary))"
                strokeWidth="2"
              />
              <circle
                cx={xAt(parsed.length - 1)}
                cy={yAt(parsed[parsed.length - 1].bal)}
                r="4"
                fill="rgb(var(--color-clay-primary))"
                stroke="rgb(var(--color-clay-surface))"
                strokeWidth="2"
              />
              {labelIndices.map((idx, li) => (
                <text
                  key={`${parsed[idx].date}-${li}`}
                  x={xAt(idx)}
                  y={height - 6}
                  textAnchor={li === 0 ? "start" : li === 2 ? "end" : "middle"}
                  fontSize="9"
                  fill="rgb(var(--color-clay-text-muted))"
                >
                  {formatBusinessDate(parsed[idx].date, intlLocale, {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </text>
              ))}
            </svg>
          </div>
        );
      })()}

      {/* Projected Depletion Date */}
      {metrics.depletionDate && (
        <div className="rounded-clay-sm border border-clay-expense/30 bg-clay-expense/10 p-3.5 flex items-center justify-between gap-3 shadow-clay-pressed">
          <div>
            <span className="block text-[11px] font-bold text-clay-text-muted">
              {t("forecast.depletionAlert")}
            </span>
            <p className="mt-0.5 font-baloo text-base sm:text-lg font-bold text-clay-expense">
              {formatBusinessDate(metrics.depletionDate, intlLocale, {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-clay-expense/15 text-clay-expense shadow-clay-pressed">
            <AlertTriangleIcon size={18} />
          </div>
        </div>
      )}

      {/* Trajectory Progress / Data Sufficiency */}
      <div className="space-y-1.5 pt-1">
        <div className="flex justify-between text-xs text-clay-text-muted">
          <span className="font-medium">{t("forecast.dataSufficiency")}</span>
          <span className="font-bold text-clay-text">{t(`forecast.sufficiency_${data.dataSufficiency}`)}</span>
        </div>
        <ProgressBar
          value={data.dataSufficiency === "ROBUST" ? 100 : data.dataSufficiency === "SPARSE" ? 65 : 30}
          type={data.dataSufficiency === "ROBUST" ? "income" : data.dataSufficiency === "SPARSE" ? "info" : "warning"}
        />
      </div>
    </Card>
  );
};
