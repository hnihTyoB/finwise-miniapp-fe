import React from "react";
import { Card } from "@/components/ui/Card";
import { AIAssistantIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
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
  const { t } = useI18n();
  return (
    <Card className="relative overflow-hidden p-5" data-period={context.period} data-currency={context.currency} data-wallet-id={context.walletId}>
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-clay-primary/10" />
      <div className="relative flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay bg-clay-primary/15 shadow-clay-pressed">
          <AIAssistantIcon size={28} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="clay-title-h2">{t("report.ai.title")}</h2>
            <span className="rounded-full bg-clay-primary/15 px-3 py-1 font-nunito text-[10px] font-bold uppercase tracking-wide text-clay-primary">{t("report.ai.comingSoon")}</span>
          </div>
          <p className="clay-caption mt-1">{t("report.ai.subtitle")}</p>
        </div>
      </div>
      <div className="relative mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {["spending", "cashFlow", "recommendation"].map((key) => (
          <div key={key} className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <div className="mb-2 h-2 w-10 rounded-full bg-clay-primary/25" />
            <p className="font-nunito text-xs font-bold text-clay-text">{t(`report.ai.${key}`)}</p>
            <p className="mt-1 text-[10px] font-semibold leading-relaxed text-clay-text-muted">{t(`report.ai.${key}Hint`)}</p>
          </div>
        ))}
      </div>
    </Card>
  );
};
