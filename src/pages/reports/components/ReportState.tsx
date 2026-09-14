import React from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ReportIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";

export const ReportSectionSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <Card className="animate-pulse p-5" aria-hidden="true">
    <div className="h-6 w-1/2 rounded-full bg-clay-text-muted/15" />
    <div className="mt-2 h-3 w-2/3 rounded-full bg-clay-text-muted/10" />
    <div className="mt-6 grid grid-cols-2 gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-20 rounded-clay bg-clay-bg shadow-clay-pressed" />
      ))}
    </div>
  </Card>
);

interface ReportErrorStateProps {
  onRetry: () => void;
}

export const ReportErrorState: React.FC<ReportErrorStateProps> = ({ onRetry }) => {
  const { t } = useI18n();
  return (
    <Card className="flex flex-col items-center gap-3 py-8 text-center" role="alert">
      <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
      <div>
        <h3 className="clay-title-h3">{t("report.states.errorTitle")}</h3>
        <p className="clay-caption mt-1 max-w-xs">{t("report.states.errorHint")}</p>
      </div>
      <Button variant="secondary" className="text-sm" onClick={onRetry}>{t("common.retry")}</Button>
    </Card>
  );
};

interface ReportEmptyStateProps {
  title?: string;
  hint?: string;
}

export const ReportEmptyState: React.FC<ReportEmptyStateProps> = ({ title, hint }) => {
  const { t } = useI18n();
  return (
    <Card className="flex flex-col items-center gap-3 py-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-info/15 shadow-clay-pressed">
        <ReportIcon size={30} />
      </div>
      <div>
        <h3 className="clay-title-h3">{title || t("report.states.emptyTitle")}</h3>
        <p className="clay-caption mt-1 max-w-xs">{hint || t("report.states.emptyHint")}</p>
      </div>
    </Card>
  );
};
