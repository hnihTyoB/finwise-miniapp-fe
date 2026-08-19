import React from "react";
import { Card } from "@/components/ui/Card";

export const SimulationSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-hidden="true">
    <div className="space-y-2">
      <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-24 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
        <div className="h-24 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      </div>
    </div>
    <Card className="p-5 space-y-4">
      <div className="h-4 w-1/4 rounded-full bg-clay-text-muted/15" />
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-8 rounded-full bg-clay-bg shadow-clay-pressed" />
      <div className="h-11 rounded-clay-sm bg-clay-primary/20" />
    </Card>
  </div>
);
