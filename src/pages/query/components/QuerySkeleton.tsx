import React from "react";
import { Card } from "@/components/ui/Card";

export const QuerySkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse pt-2" aria-hidden="true">
    <Card className="p-5 space-y-4">
      <div className="flex justify-between">
        <div className="h-5 w-20 rounded-full bg-clay-primary/20" />
        <div className="h-4 w-16 rounded-full bg-clay-text-muted/15" />
      </div>
      <div className="h-16 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-10 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
    </Card>
    <Card className="p-4 space-y-2">
      <div className="h-4 w-1/3 rounded-full bg-clay-text-muted/15" />
      <div className="h-12 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
      <div className="h-12 rounded-clay-sm bg-clay-bg shadow-clay-pressed" />
    </Card>
  </div>
);
