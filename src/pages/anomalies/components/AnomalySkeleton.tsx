import React from "react";
import { Card } from "@/components/ui/Card";

export const AnomalySkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-hidden="true">
    <Card className="p-5 space-y-3">
      <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-10 rounded-clay-sm bg-clay-primary/20" />
    </Card>
    <div className="space-y-3 pt-2">
      <div className="h-4 w-1/4 rounded-full bg-clay-text-muted/15" />
      <Card className="p-4 space-y-3">
        <div className="flex justify-between">
          <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
          <div className="h-5 w-16 rounded-full bg-clay-expense/20" />
        </div>
        <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      </Card>
    </div>
  </div>
);
