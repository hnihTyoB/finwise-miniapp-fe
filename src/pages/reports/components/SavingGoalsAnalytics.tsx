import React from "react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useI18n } from "@/i18n";
import { SavingGoalSummary } from "@/types/report";

interface SavingGoalsAnalyticsProps {
  summary: SavingGoalSummary;
  currency: string;
  onOpenGoals?: () => void;
}

export const SavingGoalsAnalytics: React.FC<SavingGoalsAnalyticsProps> = ({ summary, currency, onOpenGoals }) => {
  const { t, formatCurrency, formatNumber } = useI18n();
  const totals = summary.byCurrency.find((item) => item.currency === currency);
  const progress = Number(totals?.progressPercentage) || 0;

  return (
    <Card
      hoverable={Boolean(onOpenGoals)}
      className="p-5 focus:outline-none focus:ring-2 focus:ring-clay-primary/30"
      role={onOpenGoals ? "button" : undefined}
      tabIndex={onOpenGoals ? 0 : undefined}
      aria-label={onOpenGoals ? `${t("report.goals.title")}. ${t("common.viewDetails")}` : undefined}
      onClick={onOpenGoals}
      onKeyDown={onOpenGoals ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenGoals();
        }
      } : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="clay-title-h2">{t("report.goals.title")}</h2>
          <p className="clay-caption">{t("report.goals.subtitle")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-clay-income/15 px-3 py-1 font-nunito text-xs font-bold text-clay-income">
            {t("report.goals.active", { count: summary.activeCount })}
          </span>
          {onOpenGoals && <ChevronRightIcon size={16} aria-hidden="true" />}
        </div>
      </div>

      <div className="mt-5 rounded-clay bg-clay-bg p-4 shadow-clay-pressed">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="clay-caption">{t("report.goals.saved")}</p>
            <p className="mt-1 font-baloo text-xl font-bold text-clay-text">{formatCurrency(Number(totals?.savedAmount || 0), currency)}</p>
          </div>
          <span className="font-baloo text-lg font-bold text-clay-primary">{formatNumber(progress, { maximumFractionDigits: 1 })}%</span>
        </div>
        <ProgressBar value={progress} type="primary" className="mt-3" />
        <div className="mt-3 flex justify-between gap-3 text-xs font-semibold text-clay-text-muted">
          <span>{t("report.goals.periodContribution")}: {formatCurrency(Number(totals?.contributedInPeriod || 0), currency)}</span>
          <span className="text-right">{t("report.goals.target")}: {formatCurrency(Number(totals?.targetAmount || 0), currency)}</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div><p className="font-baloo text-lg font-bold text-clay-text">{summary.activeCount}</p><p className="clay-caption">{t("report.goals.activeLabel")}</p></div>
        <div><p className="font-baloo text-lg font-bold text-clay-text">{summary.pausedCount}</p><p className="clay-caption">{t("report.goals.pausedLabel")}</p></div>
        <div><p className="font-baloo text-lg font-bold text-clay-text">{summary.completedCount}</p><p className="clay-caption">{t("report.goals.completedLabel")}</p></div>
      </div>
    </Card>
  );
};
