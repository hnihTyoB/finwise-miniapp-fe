import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  AIAssistantIcon,
  AlertTriangleIcon,
  ChevronRightIcon,
  ClockIcon,
  LightbulbIcon,
  NotificationIcon,
  PlusIcon,
  SavingGoalIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { useAIChat } from "@/hooks/use-ai-assistant";
import { AIAssistantError } from "@/services/ai-assistant.service";
import { AIChatMessage, useAIChatStore } from "@/stores/ai-chat-store";

export interface AIChatViewProps {
  onOpenDisclaimer?: () => void;
}

export const AIChatView: React.FC<AIChatViewProps> = ({ onOpenDisclaimer }) => {
  const { t } = useI18n();
  const chatMutation = useAIChat();

  const { messages, addMessages, updateMessage, clearMessages } = useAIChatStore();
  const [questionInput, setQuestionInput] = useState("");
  const [retryCountdown, setRetryCountdown] = useState<number | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Countdown timer for Rate Limit (429)
  useEffect(() => {
    if (retryCountdown === null || retryCountdown <= 0) return;

    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
    }, 1000);

    return () => clearInterval(timer);
  }, [retryCountdown]);

  // Scroll internal chat container to bottom without affecting window scroll
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, messages[messages.length - 1]?.streamingText]);

  const streamingIntervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});

  useEffect(() => {
    return () => {
      Object.values(streamingIntervalsRef.current).forEach((interval) => clearInterval(interval));
      streamingIntervalsRef.current = {};
    };
  }, []);

  // Simulated Streaming effect for AI text response
  const streamAIResponse = (msgId: string, fullText: string) => {
    let index = 0;
    const speedMs = 15; // smooth typing interval

    if (streamingIntervalsRef.current[msgId]) {
      clearInterval(streamingIntervalsRef.current[msgId]);
    }

    const interval = setInterval(() => {
      index += 3; // type 3 chars per interval
      if (index >= fullText.length) {
        clearInterval(interval);
        delete streamingIntervalsRef.current[msgId];
        updateMessage(msgId, {
          text: fullText,
          streamingText: undefined,
          isStreaming: false,
        });
      } else {
        updateMessage(msgId, { streamingText: fullText.slice(0, index) });
      }
    }, speedMs);

    streamingIntervalsRef.current[msgId] = interval;
  };

  const handleSend = (textToSend?: string) => {
    const query = (textToSend || questionInput).trim();
    if (!query || chatMutation.isPending || retryCountdown !== null) return;

    const userMsg: AIChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const aiMsgPlaceholder: AIChatMessage = {
      id: `ai-${Date.now()}`,
      sender: "ai",
      text: "",
      streamingText: "",
      isStreaming: true,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    addMessages(userMsg, aiMsgPlaceholder);
    if (!textToSend) setQuestionInput("");

    chatMutation.mutate(
      { question: query },
      {
        onSuccess: (res) => {
          if (res.success && res.data) {
            updateMessage(aiMsgPlaceholder.id, {
              data: res.data,
              text: res.data.answer,
            });
            streamAIResponse(aiMsgPlaceholder.id, res.data.answer);
          }
        },
        onError: (err) => {
          const aiErr = err as AIAssistantError;
          if (aiErr.status === 429 && aiErr.retryAfterSeconds) {
            setRetryCountdown(aiErr.retryAfterSeconds);
          }

          updateMessage(aiMsgPlaceholder.id, {
            isStreaming: false,
            text: aiErr.message || t("ai.errors.unavailable"),
          });
        },
      }
    );
  };

  const handleQuickPrompt = (promptKey: "spending" | "reduce" | "anomalies" | "saving") => {
    const promptText = t(`ai.chat.quickPrompts.${promptKey}`);
    handleSend(promptText);
  };

  return (
    <div className="flex h-[calc(100vh-340px)] min-h-[360px] max-h-[560px] flex-col supports-[height:100dvh]:h-[calc(100dvh-340px)]">
      {/* Rate Limit Banner */}
      {retryCountdown !== null && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-clay border border-clay-warning/40 bg-clay-warning/15 p-3 text-xs font-semibold text-clay-text shadow-clay-pressed">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <ClockIcon size={18} aria-hidden="true" className="shrink-0 text-clay-warning" />
            <span>{t("ai.chat.rateLimitMessage", { seconds: retryCountdown })}</span>
          </div>
          <span className="shrink-0 font-baloo text-sm font-bold text-clay-warning">
            {t("ai.chat.countdown", { seconds: retryCountdown })}
          </span>
        </div>
      )}

      {/* Chat Messages Container */}
      <div
        ref={chatContainerRef}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-1 py-2"
        style={{
          paddingBottom: `calc(var(--zaui-safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + ${messages.length > 0 ? 120 : 80}px)`,
        }}
      >
        {messages.length === 0 ? (
          /* Empty Chat State & Quick Prompts */
          <div className="my-auto flex flex-col items-center justify-center text-center p-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-clay-primary/15 shadow-clay-raised mb-3 text-clay-primary border border-clay-highlight/30">
              <AIAssistantIcon size={36} />
            </div>
            <h3 className="clay-title-h3">{t("ai.chat.empty")}</h3>
            <p className="clay-caption mt-1 max-w-xs">{t("ai.chat.emptyHint")}</p>

            <div className="mt-6 w-full max-w-md">
              <p className="font-nunito text-xs font-bold text-clay-text-muted mb-2 uppercase tracking-wider text-left px-1">
                {t("ai.chat.quickPromptsTitle")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(["spending", "reduce", "anomalies", "saving"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="flex items-center gap-2 rounded-clay-sm border border-clay-highlight/40 bg-clay-surface p-3 text-left shadow-clay-hover transition-all duration-200 ease-in-out hover:bg-clay-primary/5 focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
                    onClick={() => handleQuickPrompt(key)}
                  >
                    <LightbulbIcon size={17} aria-hidden="true" className="shrink-0 text-clay-warning" />
                    <span className="font-nunito text-xs font-semibold text-clay-text leading-snug">
                      {t(`ai.chat.quickPrompts.${key}`)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Chat History List */
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[85%] ${
                msg.sender === "user" ? "self-end items-end" : "self-start items-start"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 px-1">
                <span className="font-nunito text-[10px] font-bold text-clay-text-muted">
                  {msg.sender === "user" ? t("common.user") : "FinWise AI"}
                </span>
                <span className="text-[10px] text-clay-text-muted/60">{msg.timestamp}</span>
              </div>

              <div
                className={`rounded-clay p-4 shadow-clay-raised transition-all duration-200 ease-in-out ${
                  msg.sender === "user"
                    ? "bg-clay-primary text-clay-on-primary rounded-br-none"
                    : "bg-clay-surface text-clay-text border border-clay-highlight/30 rounded-bl-none"
                }`}
              >
                {/* Streaming or Full text */}
                <p className="font-nunito text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.isStreaming ? msg.streamingText : msg.text}
                  {msg.isStreaming && <span className="inline-block animate-pulse ml-0.5 font-bold">▍</span>}
                </p>

                {/* Additional AI Structured Data (Highlights, Caveats, Suggested Actions) */}
                {msg.data && !msg.isStreaming && (
                  <div className="mt-3 pt-3 border-t border-clay-text/10 flex flex-col gap-2.5">
                    {/* Highlights */}
                    {msg.data.highlights.length > 0 && (
                      <div className="rounded-clay-sm bg-clay-income/10 p-2.5 border border-clay-income/30">
                        <span className="mb-1 flex items-center gap-1.5 font-nunito text-xs font-bold uppercase tracking-wider text-clay-income">
                          <SavingGoalIcon size={15} aria-hidden="true" />
                          {t("ai.chat.highlights")}
                        </span>
                        <ul className="list-disc list-inside text-xs text-clay-text space-y-0.5">
                          {msg.data.highlights.map((hl, i) => (
                            <li key={i}>{hl}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Caveats */}
                    {msg.data.caveats.length > 0 && (
                      <div className="rounded-clay-sm bg-clay-warning/10 p-2.5 border border-clay-warning/30">
                        <span className="mb-1 flex items-center gap-1.5 font-nunito text-xs font-bold uppercase tracking-wider text-clay-warning">
                          <NotificationIcon size={15} aria-hidden="true" />
                          {t("ai.chat.caveats")}
                        </span>
                        <ul className="list-disc list-inside text-xs text-clay-text space-y-0.5">
                          {msg.data.caveats.map((cv, i) => (
                            <li key={i}>{cv}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Suggested Actions */}
                    {msg.data.suggestedActions.length > 0 && (
                      <div>
                        <span className="mb-1.5 flex items-center gap-1.5 font-nunito text-[11px] font-bold uppercase tracking-wider text-clay-primary">
                          <AIAssistantIcon size={15} aria-hidden="true" />
                          {t("ai.chat.suggestedActions")}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.data.suggestedActions.map((action, i) => (
                            <button
                              key={i}
                              type="button"
                              className="inline-flex items-center gap-1 rounded-full border border-clay-primary/30 bg-clay-primary/10 px-3 py-1 text-xs font-semibold text-clay-primary shadow-clay-pressed transition-all duration-200 ease-in-out hover:bg-clay-primary/20 focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
                              onClick={() => handleSend(action)}
                            >
                              {action}
                              <ChevronRightIcon size={13} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Fixed quick prompts and input composer */}
      <div
        className="fixed inset-x-4 z-[100] mx-auto flex max-w-[54rem] flex-col gap-1"
        style={{
          bottom: "calc(var(--zaui-safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 12px)",
        }}
      >
        {messages.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto px-0.5 py-1 no-scrollbar">
            {(["spending", "reduce", "anomalies", "saving"] as const).map((key) => (
              <button
                key={key}
                type="button"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-clay-highlight/50 bg-clay-bg px-3 py-1 text-xs font-semibold text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out hover:bg-clay-primary/10 focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
                onClick={() => handleQuickPrompt(key)}
              >
                <LightbulbIcon size={15} aria-hidden="true" className="text-clay-warning" />
                {t(`ai.chat.quickPrompts.${key}`)}
              </button>
            ))}
          </div>
        )}

        <Card className="flex w-full items-center gap-2 border border-clay-highlight/40 p-2">
          <div className="min-w-0 flex-1">
            <Input
              aria-label={t("ai.chat.placeholder")}
              placeholder={t("ai.chat.placeholder")}
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={chatMutation.isPending || retryCountdown !== null}
              className="border-none text-sm shadow-none focus:ring-0"
            />
          </div>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              className="p-2 text-clay-text-muted hover:text-clay-expense text-xs font-bold shrink-0"
              onClick={clearMessages}
              disabled={chatMutation.isPending}
              aria-label={t("ai.chat.clearHistory")}
              title={t("ai.chat.clearHistory")}
            >
              <PlusIcon size={18} aria-hidden="true" />
            </Button>
          )}
          <Button
            variant="primary"
            className="px-4 py-2 text-xs font-bold shrink-0"
            onClick={() => handleSend()}
            disabled={!questionInput.trim() || chatMutation.isPending || retryCountdown !== null}
          >
            {chatMutation.isPending ? t("common.processing") : t("ai.chat.send")}
          </Button>
        </Card>

        {/* Permanent disclaimer notice for AI content accuracy compliant with Zalo review */}
        <div className="flex items-center justify-center gap-1.5 px-2 text-center">
          <AlertTriangleIcon size={12} className="shrink-0 text-clay-warning" />
          <p className="font-nunito text-[11px] text-clay-text-muted leading-tight">
            {t("ai.chat.disclaimer")}
            {onOpenDisclaimer && (
              <button
                type="button"
                onClick={onOpenDisclaimer}
                className="ml-1 font-semibold text-clay-primary hover:underline inline-flex items-center"
              >
                {t("ai.disclaimer.learnMore")}
              </button>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
