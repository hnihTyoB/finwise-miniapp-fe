import React from "react";
import { useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  AIAssistantIcon,
  ChevronRightIcon,
  LightbulbIcon,
  NotificationIcon,
  ReportIcon,
} from "@/components/ui/icons";
import { useAIInsights } from "@/hooks/use-ai-assistant";
import { useI18n } from "@/i18n";
import { FinWiseNavigationState } from "@/lib/navigation-state";
import { AIInsightsData } from "@/types/ai";
import { ReportPeriodPreset } from "@/types/report";

export interface AIInsightContext {
  period: ReportPeriodPreset;
  dateFrom: string;
  dateTo: string;
  currency: string;
  walletId?: string;
}

interface AIInsightsPreviewProps {
  context: AIInsightContext;
}

type PreviewItemKind = "trend" | "anomaly" | "recommendation";

interface PreviewItem {
  key: string;
  kind: PreviewItemKind;
  title: string;
  description: string;
}

function getPreviewItems(insights: AIInsightsData): PreviewItem[] {
  const anomalies = Array.isArray(insights?.anomalies) ? insights.anomalies : [];
  const trends = Array.isArray(insights?.trends) ? insights.trends : [];
  const recommendations = Array.isArray(insights?.recommendations) ? insights.recommendations : [];

  const primaryItems: PreviewItem[] = [
    anomalies[0] && {
      key: "anomaly-0",
      kind: "anomaly",
      title: anomalies[0].title,
      description: anomalies[0].description,
    },
    trends[0] && {
      key: "trend-0",
      kind: "trend",
      title: trends[0].title,
      description: trends[0].description,
    },
    recommendations[0] && {
      key: "recommendation-0",
      kind: "recommendation",
      title: recommendations[0].title,
      description: recommendations[0].description,
    },
  ].filter((item): item is PreviewItem => Boolean(item));

  const remainingItems: PreviewItem[] = [
    ...anomalies.slice(1).map((item, index) => ({
      key: `anomaly-${index + 1}`,
      kind: "anomaly" as const,
      title: item.title,
      description: item.description,
    })),
    ...trends.slice(1).map((item, index) => ({
      key: `trend-${index + 1}`,
      kind: "trend" as const,
      title: item.title,
      description: item.description,
    })),
    ...recommendations.slice(1).map((item, index) => ({
      key: `recommendation-${index + 1}`,
      kind: "recommendation" as const,
      title: item.title,
      description: item.description,
    })),
  ];

  return [...primaryItems, ...remainingItems].slice(0, 3);
}

export const AIInsightsPreview: React.FC<AIInsightsPreviewProps> = ({ context }) => {
  const navigate = useNavigate();
  const { t } = useI18n();

  const analysisScope = {
    dateFrom: context.dateFrom,
    dateTo: context.dateTo,
    currency: context.currency,
  };
  const insightsQuery = useAIInsights(analysisScope, Boolean(context.currency));
  const insights = insightsQuery.data?.data;
  const previewItems = insights ? getPreviewItems(insights) : [];

  const openDetailedInsights = () => {
    navigate("/ai-assistant", {
      state: {
        fromReports: true,
        tab: "insights",
        insightsTab: "insights",
        analysisScope,
      } satisfies FinWiseNavigationState,
    });
  };

  const itemStyles: Record<PreviewItemKind, string> = {
    trend: "border-clay-info/30 bg-clay-info/10",
    anomaly: "border-clay-warning/35 bg-clay-warning/10",
    recommendation: "border-clay-income/35 bg-clay-income/10",
  };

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
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="min-w-0 clay-title-h2">{t("ai.preview.title")}</h2>
            <span className="rounded-full bg-clay-income/20 px-3 py-0.5 font-nunito text-[10px] font-bold uppercase tracking-wide text-clay-income">
              {t("ai.liveBadge")}
            </span>
          </div>
          <p className="clay-caption mt-1">{t("ai.preview.subtitle")}</p>
        </div>
      </div>

      <div className="relative mt-4">
        {insightsQuery.isLoading ? (
          <div
            className="animate-pulse space-y-3 rounded-clay-sm border border-clay-highlight/30 bg-clay-bg/60 p-4"
            role="status"
            aria-label={t("common.loading")}
          >
            <div className="h-3 w-full rounded-full bg-clay-text/10" />
            <div className="h-3 w-5/6 rounded-full bg-clay-text/10" />
            <div className="h-12 w-full rounded-clay-sm bg-clay-text/10" />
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
          <div className="space-y-4">
            <div className="rounded-clay-sm border border-clay-highlight/30 bg-clay-bg p-4 shadow-clay-pressed">
              <div className="mb-2 flex items-center gap-2 text-clay-primary">
                <ReportIcon size={16} aria-hidden="true" />
                <h3 className="font-baloo text-sm font-bold">{t("ai.preview.summaryLabel")}</h3>
              </div>
              <p className="whitespace-pre-wrap font-nunito text-xs leading-relaxed text-clay-text">
                {insights.summary}
              </p>
            </div>

            {previewItems.length > 0 && (
              <div>
                <h3 className="mb-2 px-1 font-baloo text-sm font-bold text-clay-text">
                  {t("ai.preview.highlightsLabel", { count: previewItems.length })}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {previewItems.map((item) => (
                    <div
                      key={item.key}
                      className={`rounded-clay-sm border p-3 ${itemStyles[item.kind]}`}
                    >
                      <div className="mb-1 flex items-start gap-2">
                        {item.kind === "anomaly" ? (
                          <NotificationIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-clay-warning" />
                        ) : (
                          <LightbulbIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-clay-primary" />
                        )}
                        <p className="font-nunito text-xs font-bold leading-snug text-clay-text">
                          {item.title}
                        </p>
                      </div>
                      <p className="font-nunito text-[11px] leading-relaxed text-clay-text-muted">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-clay-text/10 pt-1">
              <p className="mb-1 text-center font-nunito text-[11px] font-semibold text-clay-text-muted">
                {t("ai.preview.scopeHint")}
              </p>
              <p className="mb-3 text-center font-nunito text-[10px] text-clay-text-muted/80">
                {t("ai.preview.disclaimer")}
              </p>
              <Button
                fullWidth
                className="gap-2 text-sm font-bold"
                onClick={openDetailedInsights}
              >
                {t("ai.preview.viewDetails")}
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-clay-sm border border-clay-highlight/30 bg-clay-bg p-4 text-center shadow-clay-pressed">
            <p className="font-nunito text-xs font-bold text-clay-text">{t("ai.insights.empty")}</p>
            <p className="mt-1 font-nunito text-[11px] text-clay-text-muted">{t("ai.insights.emptyHint")}</p>
          </div>
        )}
      </div>
    </Card>
  );
};
