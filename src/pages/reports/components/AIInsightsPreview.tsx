import React from "react";
import { useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  AIAssistantIcon,
  ChevronRightIcon,
  LightbulbIcon,
  NotificationIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { useAIInsights } from "@/hooks/use-ai-assistant";
import { ReportPeriodPreset } from "@/types/report";

export interface AIInsightContext {
  period: ReportPeriodPreset;
  currency: string;
  walletId?: string;
}

interface AIInsightsPreviewProps {
  context: AIInsightContext;
}

export const AIInsightsPreview: React.FC<AIInsightsPreviewProps> = ({ context }) => {
  const navigate = useNavigate();
  const { t } = useI18n();

  const insightsQuery = useAIInsights(
    { currency: context.currency },
    Boolean(context.currency)
  );

  const insights = insightsQuery.data?.data;

  return (
    <Card
      className="relative overflow-hidden p-5 border border-clay-primary/30"
      data-period={context.period}
      data-currency={context.currency}
      data-wallet-id={context.walletId}
    >
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-clay-primary/10" />
      <div className="relative flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay bg-clay-primary/15 shadow-clay-pressed text-clay-primary">
          <AIAssistantIcon size={28} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="min-w-0 clay-title-h2">{t("ai.insights.title")}</h2>
              <span className="rounded-full bg-clay-income/20 px-3 py-0.5 font-nunito text-[10px] font-bold uppercase tracking-wide text-clay-income">
                {t("ai.liveBadge")}
              </span>
            </div>
            <Button
              variant="secondary"
              className="gap-1 px-3 py-1 text-xs font-bold"
              onClick={() => navigate("/ai-assistant", { state: { tab: "insights" } })}
            >
              {t("ai.shortHeader")}
              <ChevronRightIcon size={14} aria-hidden="true" />
            </Button>
          </div>
          <p className="clay-caption mt-1">{t("ai.insights.subtitle")}</p>
        </div>
      </div>

      {/* Summary Content */}
      <div className="relative mt-4">
        {insightsQuery.isLoading ? (
          <div
            className="animate-pulse space-y-2 rounded-clay-sm border border-clay-highlight/30 bg-clay-bg/60 p-3"
            role="status"
            aria-label={t("common.loading")}
          >
            <div className="h-3 w-full rounded-full bg-clay-text/10" />
            <div className="h-3 w-4/5 rounded-full bg-clay-text/10" />
            <span className="sr-only">{t("common.loading")}</span>
          </div>
        ) : insightsQuery.isError ? (
          <div className="rounded-clay-sm border border-clay-expense/30 bg-clay-expense/5 p-3.5 shadow-clay-pressed">
            <div className="flex items-start gap-2">
              <NotificationIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-clay-expense" />
              <div className="min-w-0 flex-1">
                <p className="font-nunito text-xs font-bold text-clay-text">
                  {t("ai.preview.errorTitle")}
                </p>
                <p className="mt-1 font-nunito text-[11px] text-clay-text-muted">
                  {t("ai.errors.unavailable")}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              className="mt-3 px-4 py-1 text-xs font-bold"
              onClick={() => insightsQuery.refetch()}
            >
              {t("common.retry")}
            </Button>
          </div>
        ) : insights ? (
          <div className="rounded-clay-sm bg-clay-bg p-3.5 shadow-clay-pressed border border-clay-highlight/30">
            <p className="font-nunito text-xs text-clay-text leading-relaxed line-clamp-3">
              {insights.summary}
            </p>
            {insights.anomalies.length > 0 && (
              <div className="mt-2 text-[11px] font-bold text-clay-warning flex items-center gap-1">
                <NotificationIcon size={14} aria-hidden="true" />
                <span>
                  {insights.anomalies.length} {t("ai.insights.sections.anomalies").toLowerCase()}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {["spending", "reduce", "anomalies"].map((key) => (
              <button
                key={key}
                type="button"
                className="flex items-center gap-2 rounded-clay-sm bg-clay-bg p-3 text-left shadow-clay-pressed transition-all duration-200 ease-in-out hover:bg-clay-primary/5 focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
                onClick={() => navigate("/ai-assistant", { state: { tab: "chat" } })}
              >
                <LightbulbIcon size={17} aria-hidden="true" className="shrink-0 text-clay-warning" />
                <p className="font-nunito text-xs font-bold text-clay-text">
                  {t(`ai.chat.quickPrompts.${key}`)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};
