import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NotificationChannel, NotificationSetting } from "@/types/notification";
import { useI18n } from "@/i18n";

interface NotificationSettingsProps {
  setting: NotificationSetting;
  isSaving: boolean;
  onSave: (setting: NotificationSetting) => void;
}

const channelOptions: NotificationChannel[] = ["IN_APP", "EMAIL", "ZALO", "PUSH"];

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({ setting, isSaving, onSave }) => {
  const { t } = useI18n();
  const [draft, setDraft] = useState(setting);

  useEffect(() => setDraft(setting), [setting]);

  const toggleChannel = (channel: NotificationChannel) => {
    setDraft((current) => {
      const selected = current.channels.includes(channel);
      if (selected && current.channels.length === 1) return current;
      return { ...current, channels: selected ? current.channels.filter((item) => item !== channel) : [...current.channels, channel] };
    });
  };

  const toggles: Array<{ key: keyof Omit<NotificationSetting, "channels">; title: string; hint: string }> = [
    { key: "budgetAlertsEnabled", title: t("notification.settings.budget"), hint: t("notification.settings.budgetHint") },
    { key: "savingGoalAlertsEnabled", title: t("notification.settings.savingGoal"), hint: t("notification.settings.savingGoalHint") },
    { key: "reminderAlertsEnabled", title: t("notification.settings.reminder"), hint: t("notification.settings.reminderHint") },
    { key: "unusualTxnAlertsEnabled", title: t("notification.settings.unusual"), hint: t("notification.settings.unusualHint") },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <h2 className="clay-title-h3">{t("notification.settings.alertTitle")}</h2>
        <p className="clay-caption mt-1">{t("notification.settings.alertHint")}</p>
        <div className="mt-4 flex flex-col gap-3">
          {toggles.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
              <div><p className="font-nunito text-sm font-bold text-clay-text">{item.title}</p><p className="clay-caption mt-0.5">{item.hint}</p></div>
              <button type="button" role="switch" aria-checked={draft[item.key]} aria-label={item.title} disabled={isSaving} onClick={() => setDraft((current) => ({ ...current, [item.key]: !current[item.key] }))} className={`relative h-7 w-12 shrink-0 rounded-full border transition-all duration-200 ease-in-out disabled:opacity-50 ${draft[item.key] ? "border-clay-primary-dark/30 bg-clay-primary" : "border-clay-border bg-clay-surface shadow-clay-pressed"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out ${draft[item.key] ? "left-6" : "left-1"}`} /></button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="clay-title-h3">{t("notification.settings.channelTitle")}</h2>
        <p className="clay-caption mt-1">{t("notification.settings.channelHint")}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {channelOptions.map((channel) => {
            const selected = draft.channels.includes(channel);
            return <button type="button" key={channel} aria-pressed={selected} disabled={isSaving} onClick={() => toggleChannel(channel)} className={`rounded-clay-sm border p-3 text-left transition-all duration-200 ease-in-out disabled:opacity-50 ${selected ? "border-clay-primary/50 bg-clay-primary/15 shadow-clay-raised" : "border-clay-highlight/40 bg-clay-bg shadow-clay-pressed"}`}><span className="block font-nunito text-sm font-bold text-clay-text">{t(`notification.channel.${channel}`)}</span><span className="clay-caption mt-1 block">{t(`notification.channelHint.${channel}`)}</span></button>;
          })}
        </div>
        <p className="clay-caption mt-3">{t("notification.settings.channelRequired")}</p>
      </Card>

      <Button fullWidth disabled={isSaving} onClick={() => onSave(draft)}>{isSaving ? t("common.saving") : t("notification.settings.save")}</Button>
    </div>
  );
};

