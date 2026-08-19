import React from "react";
import { Card } from "@/components/ui/Card";

export const SubscriptionSkeleton: React.FC = () => (
  <div className="space-y-3 animate-pulse" aria-hidden="true">
    <Card className="p-4 space-y-3">
      <div className="flex justify-between">
        <div className="space-y-1.5 flex-1">
          <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
          <div className="h-3 w-1/2 rounded-full bg-clay-text-muted/10" />
        </div>
        <div className="h-5 w-20 rounded-full bg-clay-primary/20" />
      </div>
      <div className="h-8 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
    </Card>
    <Card className="p-4 space-y-3">
      <div className="flex justify-between">
        <div className="space-y-1.5 flex-1">
          <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
          <div className="h-3 w-1/2 rounded-full bg-clay-text-muted/10" />
        </div>
        <div className="h-5 w-20 rounded-full bg-clay-primary/20" />
      </div>
      <div className="h-8 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
    </Card>
  </div>
);
