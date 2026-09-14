import React from "react";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { BudgetIcon, RefreshIcon } from "@/components/ui/icons";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { Budget, BudgetUsageStatus } from "@/types/budget";

interface BudgetCardProps {
  budget: Budget;
  onClick: () => void;
}

const statusStyles: Record<BudgetUsageStatus, { badge: BadgeType; progress: BadgeType }> = {
  ON_TRACK: { badge: "income", progress: "income" },
  NEAR_LIMIT: { badge: "warning", progress: "warning" },
  EXCEEDED: { badge: "expense", progress: "expense" },
};

export const BudgetCard: React.FC<BudgetCardProps> = ({ budget, onClick }) => {
  const { formatCurrency, formatDate, formatNumber, t } = useI18n();
  const usagePercentage = Number(budget.usage.usagePercentage);
  const statusStyle = statusStyles[budget.usage.status];
  const categoryName = budget.category
    ? getCategoryDisplayName(budget.category, t)
    : t("budget.overall");

  return (
    <Card
      hoverable
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={`p-5 ${budget.isArchived ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-3">
        {budget.category ? (
          <CategoryArtwork
            icon={budget.category.icon}
            color={budget.category.color}
            archived={budget.isArchived}
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay bg-clay-warning/20 shadow-clay-raised">
            <BudgetIcon size={28} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-baloo text-lg font-bold text-clay-text">{budget.name}</h3>
            {budget.isRecurring && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-nunito text-[11px] font-bold ${
                  budget.autoRenew
                    ? "bg-clay-primary/15 text-clay-primary"
                    : "bg-clay-warning/15 text-clay-warning"
                }`}
              >
                <RefreshIcon size={11} className="shrink-0" />
                {budget.autoRenew ? t("budget.autoRenewActive") : t("budget.autoRenewPaused")}
              </span>
            )}
            {budget.isArchived && <Badge type="info">{t("common.archived")}</Badge>}
          </div>
          <p className="clay-caption truncate">{categoryName} · {t(`budget.period.${budget.period.toLowerCase()}`)}</p>
          <p className="mt-1 font-nunito text-xs font-semibold text-clay-text-muted">
            {formatDate(budget.startDate, { day: "2-digit", month: "2-digit", year: "numeric" })}
            {" – "}
            {formatDate(budget.endDate, { day: "2-digit", month: "2-digit", year: "numeric" })}
          </p>
        </div>
        <Badge type={statusStyle.badge}>{t(`budget.usageStatus.${budget.usage.status.toLowerCase()}`)}</Badge>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("budget.limit")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-text">
            {formatCurrency(Number(budget.amount), budget.currency)}
          </p>
          {Number(budget.rolloverAmount) !== 0 && (
            <p className="clay-caption mt-0.5 text-[10px] text-clay-primary">
              {Number(budget.rolloverAmount) > 0 ? "+" : ""}
              {formatCurrency(Number(budget.rolloverAmount), budget.currency)}
            </p>
          )}
        </div>
        <div className="rounded-clay-sm bg-clay-expense/10 p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("budget.spent")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-expense">
            {formatCurrency(Number(budget.usage.spentAmount), budget.currency)}
          </p>
        </div>
        <div className="rounded-clay-sm bg-clay-income/10 p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("budget.remaining")}</p>
          <p className={`mt-1 truncate font-baloo text-sm font-bold ${Number(budget.usage.remainingAmount) < 0 ? "text-clay-expense" : "text-clay-income"}`}>
            {formatCurrency(Number(budget.usage.remainingAmount), budget.currency)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="font-nunito text-xs font-bold text-clay-text-muted">{t("budget.usage")}</span>
          <span className={`font-baloo text-base font-bold ${budget.usage.status === "EXCEEDED" ? "text-clay-expense" : budget.usage.status === "NEAR_LIMIT" ? "text-clay-warning" : "text-clay-text"}`}>
            {formatNumber(usagePercentage, { maximumFractionDigits: 1 })}%
          </span>
        </div>
        <ProgressBar value={usagePercentage} type={statusStyle.progress} />
      </div>
    </Card>
  );
};
