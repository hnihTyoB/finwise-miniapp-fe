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
  const [chatIdInput, setChatIdInput] = useState(setting.zaloBotChatId ?? "");

  useEffect(() => {
    setDraft(setting);
    setChatIdInput(setting.zaloBotChatId ?? "");
  }, [setting]);

  const toggleChannel = (channel: NotificationChannel) => {
    setDraft((current) => {
      const selected = current.channels.includes(channel);
      if (selected && current.channels.length === 1) return current;
      return { ...current, channels: selected ? current.channels.filter((item) => item !== channel) : [...current.channels, channel] };
    });
  };

  const handleSave = () => {
    onSave({
      ...draft,
      // Chỉ gửi zaloBotChatId khi kênh ZALO được bật
      zaloBotChatId: draft.channels.includes("ZALO") ? (chatIdInput.trim() || null) : draft.zaloBotChatId,
    });
  };

  const isZaloEnabled = draft.channels.includes("ZALO");
  const isZaloLinked = !!draft.zaloBotChatId;

  const toggles: Array<{ key: keyof Omit<NotificationSetting, "channels" | "zaloBotChatId">; title: string; hint: string }> = [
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

      {/* Section liên kết Zalo Bot — hiển thị khi kênh ZALO được bật */}
      {isZaloEnabled && (
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl">💬</span>
            <div className="flex-1">
              <h2 className="clay-title-h3">{t("notification.zaloBotLink.title")}</h2>
              {isZaloLinked ? (
                <p className="clay-caption mt-1 font-semibold text-green-600">{t("notification.zaloBotLink.linked")}</p>
              ) : (
                <p className="clay-caption mt-1">{t("notification.zaloBotLink.hint")}</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            <input
              id="zalo-bot-chat-id"
              type="text"
              value={chatIdInput}
              onChange={(e) => setChatIdInput(e.target.value)}
              placeholder={t("notification.zaloBotLink.placeholder")}
              disabled={isSaving}
              maxLength={100}
              className="w-full rounded-clay-sm border border-clay-border bg-clay-bg px-3 py-2 font-nunito text-sm text-clay-text shadow-clay-pressed placeholder:text-clay-text/40 focus:border-clay-primary focus:outline-none disabled:opacity-50"
            />
            <div className="flex gap-2">
              {isZaloLinked && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setChatIdInput("");
                    setDraft((prev) => ({ ...prev, zaloBotChatId: null }));
                  }}
                  className="rounded-clay-sm border border-red-300 bg-red-50 px-3 py-1.5 font-nunito text-xs font-bold text-red-600 shadow-clay-pressed transition-all duration-200 hover:bg-red-100 disabled:opacity-50"
                >
                  {t("notification.zaloBotLink.unlink")}
                </button>
              )}
            </div>
          </div>
        </Card>
      )}

      <Button fullWidth disabled={isSaving} onClick={handleSave}>{isSaving ? t("common.saving") : t("notification.settings.save")}</Button>
    </div>
  );
};

