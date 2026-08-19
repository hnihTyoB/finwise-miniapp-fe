import React from "react";
import { Card } from "@/components/ui/Card";

export const ForecastSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-hidden="true">
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="h-3 w-1/3 rounded-full bg-clay-text-muted/15" />
          <div className="h-7 w-1/2 rounded-full bg-clay-text-muted/20" />
        </div>
        <div className="h-6 w-20 rounded-full bg-clay-primary/20" />
      </div>
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="h-16 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
        <div className="h-16 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      </div>
      <div className="h-3 rounded-full bg-clay-bg shadow-clay-pressed" />
    </Card>

    <div className="space-y-3 pt-2">
      <div className="h-5 w-1/3 rounded-full bg-clay-text-muted/15" />
      <Card className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
          <div className="h-5 w-16 rounded-full bg-clay-warning/20" />
        </div>
        <div className="h-3 rounded-full bg-clay-bg shadow-clay-pressed" />
      </Card>
    </div>
  </div>
);
