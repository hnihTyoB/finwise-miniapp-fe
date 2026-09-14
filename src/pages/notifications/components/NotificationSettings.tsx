import React, { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NotificationChannel, NotificationSetting } from "@/types/notification";
import { useI18n } from "@/i18n";
import { zaloBotService, ZaloLinkCodeData } from "@/services/zalo-bot.service";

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

  // State cho luồng kết nối 1 chạm (Phase 2)
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [linkCodeData, setLinkCodeData] = useState<ZaloLinkCodeData | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isCopied, setIsCopied] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setDraft(setting);
    setChatIdInput(setting.zaloBotChatId ?? "");
  }, [setting]);

  // Bộ đếm ngược thời gian hết hạn mã liên kết
  useEffect(() => {
    if (!linkCodeData || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setLinkCodeData(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [linkCodeData, timeLeft]);

  // Auto-polling trạng thái kết nối khi modal mã liên kết đang mở
  useEffect(() => {
    if (!linkCodeData) {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      return;
    }

    pollTimerRef.current = setInterval(async () => {
      try {
        const status = await zaloBotService.getLinkStatus();
        if (status.linked && status.zaloBotChatId) {
          // Tự động cập nhật trạng thái đã liên kết
          setDraft((prev) => ({
            ...prev,
            zaloBotChatId: status.zaloBotChatId,
            channels: Array.from(new Set([...prev.channels, "ZALO" as NotificationChannel])),
          }));
          setChatIdInput(status.zaloBotChatId);
          setLinkCodeData(null);
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        }
      } catch {
        // Bỏ qua lỗi polling mạng tạm thời
      }
    }, 2500);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [linkCodeData]);

  const toggleChannel = (channel: NotificationChannel) => {
    setDraft((current) => {
      const selected = current.channels.includes(channel);
      if (selected && current.channels.length === 1) return current;
      return { ...current, channels: selected ? current.channels.filter((item) => item !== channel) : [...current.channels, channel] };
    });
  };

  const handleCreateLinkCode = async () => {
    setIsGeneratingCode(true);
    try {
      const data = await zaloBotService.createLinkCode();
      setLinkCodeData(data);
      setTimeLeft(data.expiresInSeconds);
      setIsCopied(false);
    } catch (err: any) {
      console.error("Failed to generate link code:", err);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleCopyCode = async () => {
    if (!linkCodeData) return;
    try {
      await navigator.clipboard.writeText(linkCodeData.linkCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Fallback nếu clipboard API bị chặn
    }
  };

  const handleUnlink = async () => {
    try {
      await zaloBotService.unlink();
      setChatIdInput("");
      setDraft((prev) => ({ ...prev, zaloBotChatId: null }));
    } catch (err: any) {
      console.error("Failed to unlink Zalo bot:", err);
    }
  };

  const handleSave = () => {
    onSave({
      ...draft,
      zaloBotChatId: draft.channels.includes("ZALO") ? (chatIdInput.trim() || null) : draft.zaloBotChatId,
    });
  };

  const isZaloEnabled = draft.channels.includes("ZALO");
  const isZaloLinked = Boolean(draft.zaloBotChatId);

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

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
                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-0.5 font-nunito text-xs font-bold text-green-700">
                    <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
                    {t("notification.zaloBotLink.linked")}
                  </span>
                  <span className="clay-caption text-xs text-clay-text/60">({draft.zaloBotChatId})</span>
                </div>
              ) : (
                <p className="clay-caption mt-1">{t("notification.zaloBotLink.hint")}</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {/* TH1: Chưa liên kết -> Hiện nút kết nối 1 chạm */}
            {!isZaloLinked && !linkCodeData && (
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  disabled={isGeneratingCode || isSaving}
                  onClick={handleCreateLinkCode}
                  className="bg-blue-600 text-white hover:bg-blue-700 shadow-clay-raised"
                >
                  {isGeneratingCode ? t("common.loading") : t("notification.zaloBotLink.oneClickBtn")}
                </Button>
              </div>
            )}

            {/* TH2: Đang hiển thị Modal mã liên kết 1 chạm */}
            {linkCodeData && (
              <div className="rounded-clay-md border border-blue-200 bg-blue-50/70 p-4 shadow-clay-pressed flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-nunito text-sm font-bold text-blue-900">
                    {t("notification.zaloBotLink.oneClickTitle")}
                  </h4>
                  <span className="rounded bg-blue-200/80 px-2 py-0.5 font-mono text-xs font-bold text-blue-800">
                    {t("notification.zaloBotLink.codeExpires")}: {formatSeconds(timeLeft)}
                  </span>
                </div>

                <p className="clay-caption text-xs text-blue-800">
                  {t("notification.zaloBotLink.oneClickDesc")}
                </p>

                {/* Box hiển thị mã lớn */}
                <div className="flex items-center justify-between rounded-clay-sm bg-white p-3 border border-blue-200 shadow-clay-pressed">
                  <span className="font-mono text-xl font-extrabold tracking-widest text-blue-900">
                    {linkCodeData.linkCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="rounded-clay-sm bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-200 transition-colors"
                  >
                    {isCopied ? t("notification.zaloBotLink.copied") : t("notification.zaloBotLink.copyCode")}
                  </button>
                </div>

                {/* Nút mở thẳng sang Zalo */}
                <div className="flex gap-2">
                  <a
                    href={linkCodeData.deepLinkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 rounded-clay-sm bg-blue-600 px-3 py-2 text-center font-nunito text-xs font-bold text-white shadow-clay-raised hover:bg-blue-700 transition-colors"
                  >
                    {t("notification.zaloBotLink.openZalo")}
                  </a>
                  <button
                    type="button"
                    onClick={() => setLinkCodeData(null)}
                    className="rounded-clay-sm border border-gray-300 bg-white px-3 py-2 font-nunito text-xs font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    {t("common.cancel")}
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping"></span>
                  <span className="clay-caption text-xs text-blue-700 font-medium">
                    {t("notification.zaloBotLink.waiting")}
                  </span>
                </div>
              </div>
            )}

            {/* TH3: Đã liên kết -> Hiện nút Hủy liên kết */}
            {isZaloLinked && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="clay-caption text-xs text-green-700 font-semibold">
                  {t("notification.zaloBotLink.successLinked")}
                </span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleUnlink}
                  className="rounded-clay-sm border border-red-300 bg-red-50 px-3 py-1.5 font-nunito text-xs font-bold text-red-600 shadow-clay-pressed transition-all duration-200 hover:bg-red-100 disabled:opacity-50"
                >
                  {t("notification.zaloBotLink.unlink")}
                </button>
              </div>
            )}

            {/* Mục nhập thủ công (Dành cho quản trị viên hoặc fallback) */}
            <div className="border-t border-clay-border/50 pt-2">
              <button
                type="button"
                onClick={() => setShowManualInput((prev) => !prev)}
                className="clay-caption text-xs text-clay-primary hover:underline"
              >
                {showManualInput ? t("notification.zaloBotLink.hideManual") : t("notification.zaloBotLink.manualToggle")}
              </button>

              {showManualInput && (
                <div className="mt-2 flex flex-col gap-2">
                  <input
                    id="zalo-bot-chat-id"
                    type="text"
                    value={chatIdInput}
                    onChange={(e) => setChatIdInput(e.target.value)}
                    placeholder={t("notification.zaloBotLink.placeholder")}
                    disabled={isSaving}
                    maxLength={100}
                    className="w-full rounded-clay-sm border border-clay-border bg-clay-bg px-3 py-2 font-nunito text-xs text-clay-text shadow-clay-pressed placeholder:text-clay-text/40 focus:border-clay-primary focus:outline-none disabled:opacity-50"
                  />
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      <Button fullWidth disabled={isSaving} onClick={handleSave}>
        {isSaving ? t("common.saving") : t("notification.settings.save")}
      </Button>
    </div>
  );
};
