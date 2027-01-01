import React from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NotificationIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { AIAssistantError } from "@/services/ai-assistant.service";

interface AIErrorStateProps {
  error: Error | null;
  onRetry?: () => void;
  showIcon?: boolean;
}

export const AIErrorState: React.FC<AIErrorStateProps> = ({ error, onRetry, showIcon = true }) => {
  const { t } = useI18n();

  const isRateLimit = (error as AIAssistantError)?.status === 429;
  const is503NotConfigured = (error as AIAssistantError)?.code === "AI_PROVIDER_NOT_CONFIGURED";

  const title = t("common.error");
  let message = error?.message || t("ai.errors.unavailable");

  if (isRateLimit) {
    message = t("ai.errors.rateLimit");
  } else if (is503NotConfigured) {
    message = t("ai.errors.notConfigured");
  }

  return (
    <Card className="p-6 text-center border border-clay-expense/30 bg-clay-expense/5">
      {showIcon && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-clay-expense/15 text-clay-expense font-bold text-xl shadow-clay-raised">
          <NotificationIcon size={25} aria-hidden="true" />
        </div>
      )}
      <h3 className="font-baloo text-lg font-bold text-clay-text mb-1">{title}</h3>
      <p className="clay-caption max-w-md mx-auto mb-4 text-clay-text-muted">{message}</p>
      {onRetry && !isRateLimit && (
        <Button variant="secondary" className="px-5 text-xs font-bold" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </Card>
  );
};
