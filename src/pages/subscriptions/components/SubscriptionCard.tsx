import React from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DiscoveredSubscription } from "@/types/subscription";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";

interface SubscriptionCardProps {
  item: DiscoveredSubscription;
  onConvertToReminder: (item: DiscoveredSubscription) => void;
  onConvertToRecurring: (item: DiscoveredSubscription) => void;
  isConverting?: boolean;
  isCreatingRecurring?: boolean;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  item,
  onConvertToReminder,
  onConvertToRecurring,
  isConverting,
  isCreatingRecurring,
}) => {
  const { t, formatCurrency, formatNumber, intlLocale } = useI18n();

  const latestAmount = parseFloat(item.latestAmount);

  return (
    <Card className="space-y-3 p-4 shadow-clay-raised">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-clay-text text-sm font-baloo">{item.merchantName}</h4>
            <Badge type="primary" className="text-[10px] px-2 py-0.5">
              {t(`subscriptions.freq_${item.frequency}`)}
            </Badge>
          </div>
          <p className="text-xs text-clay-text-muted mt-0.5 font-medium">
            {getCategoryDisplayName({ name: item.categoryName }, t)} • {item.occurrenceCount} {t("subscriptions.occurrences")}
          </p>
        </div>

        <div className="text-right">
          <p className="font-bold text-clay-primary text-sm">
            {formatCurrency(latestAmount, item.currency)}
          </p>
          <span className="text-[10px] text-clay-text-muted block font-medium">
            {t("subscriptions.confidence")}: {(item.confidenceScore * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Price Drift Alert */}
      {item.isPriceDrift && (
        <div className="bg-clay-warning-soft border border-clay-warning/40 px-3 py-1.5 rounded-clay-sm flex items-center justify-between text-xs shadow-clay-pressed">
          <span className="text-clay-text font-bold">
            ⚠️ {t("subscriptions.priceHikeAlert")}
          </span>
          <span className="font-bold text-clay-warning">
            +{formatNumber(item.priceDriftPercentage ?? 0, { maximumFractionDigits: 1 })}%
          </span>
        </div>
      )}

      {/* Next Expected Billing Date */}
      <div className="flex items-center justify-between pt-2 border-t border-clay-border/40 text-xs">
        <span className="text-clay-text-muted font-medium">
          {t("subscriptions.nextBilling")}: {" "}
          <b className="text-clay-text font-bold">
            {formatBusinessDate(item.nextExpectedAt, intlLocale, { day: "2-digit", month: "2-digit", year: "numeric" })}
          </b>
        </span>

        {item.isLinkedToReminder ? (
          <Badge type="income" className="text-[10px]">
            {t("subscriptions.trackedInReminders")}
          </Badge>
        ) : (
          <Button
            variant="secondary"
            onClick={() => onConvertToReminder(item)}
            disabled={isConverting}
            className="text-[11px] py-1 px-3"
          >
            {isConverting ? t("common.processing") : t("subscriptions.convertToReminderBtn")}
          </Button>
        )}
      </div>

      <Button
        variant="primary"
        fullWidth
        onClick={() => onConvertToRecurring(item)}
        disabled={isCreatingRecurring}
        className="text-xs py-2"
      >
        {isCreatingRecurring ? t("common.processing") : t("recurringTransactions.subscription.button")}
      </Button>
    </Card>
  );
};
