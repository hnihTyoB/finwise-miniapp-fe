import React from "react";
import { Card } from "@/components/ui/Card";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { BudgetDepletionItem } from "@/types/forecast";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";

interface BudgetDepletionListProps {
  items: BudgetDepletionItem[];
}

export const BudgetDepletionList: React.FC<BudgetDepletionListProps> = ({ items }) => {
  const { t, formatCurrency, intlLocale } = useI18n();

  if (items.length === 0) {
    return (
      <Card className="text-center py-6 text-clay-text-muted p-5">
        <p className="text-xs font-medium">{t("forecast.noActiveBudgets")}</p>
      </Card>
    );
  }

  const getRiskType = (risk: BudgetDepletionItem["riskLevel"]): BadgeType => {
    switch (risk) {
      case "CRITICAL":
      case "HIGH":
        return "expense";
      case "MEDIUM":
        return "warning";
      case "LOW":
        return "income";
      default:
        return "info";
    }
  };

  return (
    <div className="space-y-3">
      {items.map((budget) => {
        const spent = parseFloat(budget.spentAmount);
        const limit = parseFloat(budget.budgetAmount);
        const percent = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
        const recommendedDailySpend = parseFloat(budget.recommendedDailySpend);

        return (
          <Card key={budget.budgetId} className="space-y-3 p-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-clay-text text-sm font-baloo">{budget.budgetName}</h4>
                {budget.categoryName && (
                  <p className="text-[11px] text-clay-text-muted">{budget.categoryName}</p>
                )}
                <p className="text-xs text-clay-text-muted mt-0.5">
                  {formatCurrency(spent, budget.currency)} / {formatCurrency(limit, budget.currency)}
                </p>
              </div>
              <Badge type={getRiskType(budget.riskLevel)} className="text-[11px] px-2.5 py-0.5">
                {t(`forecast.risk_${budget.riskLevel}`)}
              </Badge>
            </div>

            <ProgressBar
              value={percent}
              type={percent >= 90 ? "expense" : percent >= 75 ? "warning" : "primary"}
            />

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 text-clay-text-muted">
              <div>
                <span className="block text-[11px]">{t("forecast.projectedExhaustion")}</span>
                <span className="font-bold text-clay-text text-xs">
                  {budget.projectedExhaustionDate
                    ? formatBusinessDate(budget.projectedExhaustionDate, intlLocale, {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })
                    : t("forecast.onTrackToEnd")}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[11px]">{t("forecast.dailyCap")}</span>
                <span className="font-bold text-clay-primary text-xs">
                  {formatCurrency(recommendedDailySpend, budget.currency)}
                </span>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
