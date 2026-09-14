import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useRecurringHistory, useRecurringPreview } from "@/hooks/use-recurring-transactions";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";
import { RecurringTransactionSchedule } from "@/types/recurring-transaction";

interface Props {
  schedule: RecurringTransactionSchedule | null;
  onClose: () => void;
}

export const RecurringTransactionDetailsModal: React.FC<Props> = ({ schedule, onClose }) => {
  const { t, formatCurrency, intlLocale } = useI18n();
  const id = schedule?.id || "";
  const preview = useRecurringPreview(id, Boolean(schedule));
  const history = useRecurringHistory(id, Boolean(schedule));
  const formatDate = (value: string) => formatBusinessDate(value, intlLocale, {
    day: "2-digit", month: "2-digit", year: "numeric",
  });

  return (
    <Modal isOpen={Boolean(schedule)} onClose={onClose} title={t("recurringTransactions.detailsTitle")}>
      <div className="space-y-5">
        {schedule && (
          <div className="space-y-3 rounded-clay-md bg-clay-surface p-3.5 shadow-clay-card border border-clay-border/40">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-baloo text-base font-bold text-clay-text">
                    {schedule.description || getCategoryDisplayName(schedule.category, t)}
                  </h3>
                  <Badge type={schedule.isActive ? "income" : "info"}>
                    {schedule.isActive ? t("recurringTransactions.active") : t("recurringTransactions.paused")}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-clay-text-muted">
                  {schedule.wallet?.name} • {getCategoryDisplayName(schedule.category, t)}
                  {schedule.location ? ` • ${schedule.location}` : ""}
                </p>
              </div>
              <p className={`font-baloo text-lg font-bold ${schedule.type === "INCOME" ? "text-clay-income" : "text-clay-expense"}`}>
                {formatCurrency(Number(schedule.amount), schedule.wallet?.currency || "VND")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-clay-sm bg-clay-bg p-3 text-xs shadow-clay-pressed">
              <div>
                <span className="block text-clay-text-muted">{t("recurringTransactions.cycle")}</span>
                <b className="text-clay-text">
                  {t(`recurringTransactions.frequency.${schedule.frequency}`)} × {schedule.repeatInterval}
                </b>
              </div>
              <div>
                <span className="block text-clay-text-muted">{t("recurringTransactions.nextRun")}</span>
                <b className="text-clay-text">
                  {schedule.nextRunAt ? formatDate(schedule.nextRunAt) : "—"}
                </b>
              </div>
              <div>
                <span className="block text-clay-text-muted">{t("recurringTransactions.form.anchorDate")}</span>
                <b className="text-clay-text">{formatDate(schedule.anchorDate)}</b>
              </div>
              <div>
                <span className="block text-clay-text-muted">{t("recurringTransactions.reminder")}</span>
                <b className="text-clay-primary">
                  {schedule.remindDaysBefore !== null && schedule.remindDaysBefore !== undefined
                    ? (schedule.remindDaysBefore === 0
                        ? t("recurringTransactions.reminderBadgeSameDay")
                        : t("recurringTransactions.reminderBadge", { days: schedule.remindDaysBefore }))
                    : t("recurringTransactions.reminderOff")}
                </b>
              </div>
              {schedule.endDate && (
                <div className="col-span-2">
                  <span className="block text-clay-text-muted">{t("recurringTransactions.form.endDate")}</span>
                  <b className="text-clay-text">{formatDate(schedule.endDate)}</b>
                </div>
              )}
            </div>
          </div>
        )}

        <section className="space-y-2">
          <h4 className="font-baloo text-sm font-bold text-clay-text">{t("recurringTransactions.previewTitle")}</h4>
          {preview.isLoading && <div className="h-16 animate-pulse rounded-clay bg-clay-bg shadow-clay-pressed" />}
          {preview.isError && <p className="text-xs text-clay-expense">{t("recurringTransactions.detailsError")}</p>}
          {preview.data && (
            <div className="flex flex-wrap gap-2">
              {preview.data.data.dates.map((date) => <Badge key={date} type="primary">{formatDate(date)}</Badge>)}
              {preview.data.data.dates.length === 0 && <p className="text-xs text-clay-text-muted">{t("recurringTransactions.noFutureDates")}</p>}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h4 className="font-baloo text-sm font-bold text-clay-text">{t("recurringTransactions.historyTitle")}</h4>
          {history.isLoading && <div className="space-y-2"><div className="h-16 animate-pulse rounded-clay bg-clay-bg shadow-clay-pressed" /><div className="h-16 animate-pulse rounded-clay bg-clay-bg shadow-clay-pressed" /></div>}
          {history.isError && <p className="text-xs text-clay-expense">{t("recurringTransactions.detailsError")}</p>}
          {history.data?.data.length === 0 && <p className="text-xs text-clay-text-muted">{t("recurringTransactions.noHistory")}</p>}
          <div className="space-y-2">
            {history.data?.data.map((occurrence) => (
              <Card key={occurrence.id} className="flex items-start justify-between gap-3 p-3 shadow-clay-pressed">
                <div>
                  <p className="font-nunito text-sm font-bold text-clay-text">{formatDate(occurrence.scheduledFor)}</p>
                  {occurrence.failureMessage && <p className="mt-1 text-xs text-clay-expense">{occurrence.failureMessage}</p>}
                  <p className="mt-1 text-[10px] text-clay-text-muted">{t("recurringTransactions.attempts", { count: occurrence.attemptCount })}</p>
                </div>
                <Badge type={occurrence.status === "POSTED" ? "income" : "expense"}>{t(`recurringTransactions.status.${occurrence.status}`)}</Badge>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
};
