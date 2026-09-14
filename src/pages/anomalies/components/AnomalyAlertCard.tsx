import React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { FlaggedAnomalyTransaction } from "@/types/anomaly";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";

interface AnomalyAlertCardProps {
  item: FlaggedAnomalyTransaction;
}

export const AnomalyAlertCard: React.FC<AnomalyAlertCardProps> = ({ item }) => {
  const { t, formatCurrency, intlLocale } = useI18n();

  const amountNum = parseFloat(item.amount);

  const getSeverityBadge = (score: number) => {
    if (score >= 0.85) {
      return <Badge type="expense" className="text-[10px] px-2 py-0.5">{t("anomalies.severity.CRITICAL")}</Badge>;
    }
    if (score >= 0.70) {
      return <Badge type="warning" className="text-[10px] px-2 py-0.5">{t("anomalies.severity.HIGH")}</Badge>;
    }
    return <Badge type="info" className="text-[10px] px-2 py-0.5">{t("anomalies.severity.ELEVATED")}</Badge>;
  };

  return (
    <Card className="space-y-3 p-4 border border-clay-expense/30 bg-clay-expense-soft shadow-clay-raised">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs text-clay-text-muted font-medium block">
            {formatBusinessDate(item.date, intlLocale, { day: "2-digit", month: "2-digit", year: "numeric" })}
          </span>
          <h4 className="font-bold text-clay-text text-sm font-baloo mt-0.5">
            {getCategoryDisplayName({ name: item.categoryName }, t)}
          </h4>
          <span className="text-[11px] text-clay-text-muted">{item.walletName}</span>
        </div>
        <div className="text-right space-y-1">
          <p className="font-bold text-clay-expense text-sm">
            {formatCurrency(amountNum, item.currency)}
          </p>
          {getSeverityBadge(item.anomalyScore)}
        </div>
      </div>

      <p className="text-xs text-clay-text leading-relaxed bg-clay-surface p-3 rounded-clay-sm border border-clay-border/40 shadow-clay-pressed">
        {item.explanation}
      </p>

      {item.reasonCodes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {item.reasonCodes.map((code) => (
            <span
              key={code}
              className="text-[10px] bg-clay-surface px-2.5 py-1 rounded-full border border-clay-border/50 text-clay-text-muted font-semibold shadow-clay-pressed"
            >
              #{t(`anomalies.code_${code}`)}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
};
