import React from "react";
import { Card } from "@/components/ui/Card";

export const SavingGoalSkeleton: React.FC = () => (
  <Card className="animate-pulse p-5" aria-hidden="true">
    <div className="flex items-start gap-3">
      <div className="h-12 w-12 shrink-0 rounded-clay bg-clay-text-muted/15 shadow-clay-pressed" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-5 w-2/3 rounded-full bg-clay-text-muted/15" />
        <div className="h-3 w-1/2 rounded-full bg-clay-text-muted/10" />
      </div>
      <div className="h-6 w-16 rounded-full bg-clay-income/15" />
    </div>
    <div className="mt-5 grid grid-cols-3 gap-2">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-14 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      ))}
    </div>
    <div className="mt-4 h-4 rounded-full bg-clay-bg shadow-clay-pressed" />
  </Card>
);
