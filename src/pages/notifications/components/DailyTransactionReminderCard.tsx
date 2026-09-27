import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";
import { DailyTransactionReminder, UpdateDailyTransactionReminderInput } from "@/types/reminder";

interface DailyTransactionReminderCardProps {
  reminder: DailyTransactionReminder | undefined;
  isLoading: boolean;
  isSaving: boolean;
  onUpdate: (payload: UpdateDailyTransactionReminderInput) => void;
}

export const DailyTransactionReminderCard: React.FC<DailyTransactionReminderCardProps> = ({
  reminder,
  isLoading,
  isSaving,
  onUpdate,
}) => {
  const { t } = useI18n();

  const [isActive, setIsActive] = useState(reminder?.isActive ?? false);
  const [time, setTime] = useState(reminder?.time ?? "20:00");

  useEffect(() => {
    if (reminder) {
      setIsActive(reminder.isActive);
      setTime(reminder.time);
    }
  }, [reminder]);

  const hasTransactionToday = reminder?.hasCreatedTransactionToday ?? false;

  const handleToggle = () => {
    const newActive = !isActive;
    setIsActive(newActive);
    onUpdate({ isActive: newActive, time });
  };

  const handleTimeChange = (newTime: string) => {
    setTime(newTime);
    onUpdate({ isActive, time: newTime });
  };

  return (
    <Card className="p-5">
      {/* ── Header row ─────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {/* Icon */}
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-clay shadow-clay-raised transition-all duration-200 ${
              isActive ? "bg-clay-warning" : "bg-clay-bg shadow-clay-pressed"
            }`}
            aria-hidden="true"
          >
            <span className="text-xl">⏰</span>
          </div>

          {/* Title + today badge */}
          <div className="min-w-0">
            <p className="font-nunito text-sm font-bold text-clay-text leading-tight">
              {t("reminder.daily.title")}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {isLoading ? (
                <span className="h-5 w-24 animate-pulse rounded-full bg-clay-bg" />
              ) : hasTransactionToday ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-0.5 font-nunito text-xs font-bold text-green-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                  {t("reminder.daily.todayDone")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-clay-warning/20 px-2.5 py-0.5 font-nunito text-xs font-bold text-clay-warning">
                  <span className="h-1.5 w-1.5 rounded-full bg-clay-warning" />
                  {t("reminder.daily.todayPending")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Toggle switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label={t("reminder.daily.toggleLabel")}
          disabled={isSaving || isLoading}
          onClick={handleToggle}
          className={`relative h-7 w-12 shrink-0 rounded-full border transition-all duration-200 ease-in-out disabled:opacity-50 ${
            isActive
              ? "border-clay-primary-dark/30 bg-clay-primary"
              : "border-clay-border bg-clay-surface shadow-clay-pressed"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out ${
              isActive ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>

      {/* ── Description ────────────────────────────────────── */}
      <p className="clay-caption mt-3">{t("reminder.daily.hint")}</p>

      {/* ── Settings panel — shown when active ─────────────── */}
      {isActive && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Time picker */}
          <div className="flex items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <span className="font-nunito text-sm font-semibold text-clay-text-muted flex-1">
              {t("reminder.daily.timeLabel")}
            </span>
            <input
              type="time"
              value={time}
              disabled={isSaving}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="rounded-clay-sm border border-transparent bg-clay-surface px-3 py-1.5 font-nunito text-sm font-bold text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 disabled:opacity-50"
              aria-label={t("reminder.daily.timeLabel")}
            />
          </div>
        </div>
      )}

      {/* ── Next trigger info ───────────────────────────────── */}
      {isActive && reminder?.nextTriggerAt && (
        <p className="clay-caption mt-2 text-center">
          {t("reminder.daily.nextTrigger")}{" "}
          <span className="font-bold text-clay-text">
            {new Intl.DateTimeFormat("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(reminder.nextTriggerAt))}
          </span>
        </p>
      )}
    </Card>
  );
};
