import React from "react";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";

export const AISkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-4 animate-pulse" role="status" aria-label={t("common.loading")}>
      <Card className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-clay bg-clay-primary/20" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded-full bg-clay-text/15" />
            <div className="h-3 w-1/2 rounded-full bg-clay-text/10" />
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-12 w-full rounded-clay bg-clay-bg/60 border border-clay-highlight/30" />
          ))}
        </div>
      </Card>
    </div>
  );
};
