import React from "react";
import { Badge } from "@/components/ui/Badge";
import { TranslationFunction } from "@/i18n";
import { Reminder } from "@/types/reminder";

interface ReminderCardProps {
  reminder: Reminder;
  formatDate: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
  t: TranslationFunction;
  isProcessing: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

export const ReminderCard: React.FC<ReminderCardProps> = ({ reminder, formatDate, t, isProcessing, onEdit, onToggle, onDelete }) => (
  <article className="rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-4 shadow-clay-raised transition-all duration-200 ease-in-out">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Badge type={reminder.type === "RECURRING_PAYMENT" ? "warning" : "primary"}>{t(`reminder.type.${reminder.type}`)}</Badge>
          <Badge type={reminder.isActive ? "income" : "info"}>{t(reminder.isActive ? "reminder.active" : "reminder.paused")}</Badge>
        </div>
        <h3 className="mt-2 font-baloo text-lg font-bold text-clay-text">{reminder.title}</h3>
        {reminder.message && <p className="mt-1 whitespace-pre-wrap font-nunito text-sm text-clay-text-muted">{reminder.message}</p>}
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-clay-sm shadow-clay-pressed ${reminder.type === "RECURRING_PAYMENT" ? "bg-clay-warning/20" : "bg-clay-primary/20"}`} aria-hidden="true">
        <span className="font-baloo text-xl font-bold text-clay-text">{reminder.type === "RECURRING_PAYMENT" ? "$" : "⏰"}</span>
      </div>
    </div>
    <dl className="mt-4 grid grid-cols-1 gap-2 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed sm:grid-cols-2">
      <div><dt className="clay-caption">{t("reminder.schedule")}</dt><dd className="font-nunito text-sm font-bold text-clay-text">{t(`reminder.frequency.${reminder.frequency}`, { count: reminder.repeatInterval })}</dd></div>
      <div><dt className="clay-caption">{t("reminder.nextTrigger")}</dt><dd className="font-nunito text-sm font-bold text-clay-text">{reminder.nextTriggerAt ? formatDate(reminder.nextTriggerAt, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : t("reminder.noNextTrigger")}</dd></div>
    </dl>
    <div className="mt-3 flex flex-wrap justify-end gap-2">
      <button type="button" disabled={isProcessing} onClick={onToggle} className="rounded-full px-3 py-1.5 font-nunito text-xs font-bold text-clay-primary transition-all duration-200 ease-in-out hover:bg-clay-primary/10 disabled:opacity-50">{t(reminder.isActive ? "reminder.pause" : "reminder.resume")}</button>
      <button type="button" disabled={isProcessing} onClick={onEdit} className="rounded-full px-3 py-1.5 font-nunito text-xs font-bold text-clay-text transition-all duration-200 ease-in-out hover:bg-clay-bg disabled:opacity-50">{t("common.edit")}</button>
      <button type="button" disabled={isProcessing} onClick={onDelete} className="rounded-full px-3 py-1.5 font-nunito text-xs font-bold text-clay-expense transition-all duration-200 ease-in-out hover:bg-clay-expense/10 disabled:opacity-50">{t("common.delete")}</button>
    </div>
  </article>
);
