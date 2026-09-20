import React from "react";
import { Card } from "@/components/ui/Card";

export const StatementSkeleton: React.FC = () => (
  <Card className="animate-pulse p-5" aria-hidden="true">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2">
        <div className="h-6 w-24 rounded-full bg-clay-text-muted/15" />
        <div className="h-6 w-20 rounded-full bg-clay-text-muted/10" />
      </div>
      <div className="h-6 w-28 rounded-full bg-clay-primary/20" />
    </div>

    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="h-16 rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed space-y-2">
          <div className="h-3 w-12 rounded-full bg-clay-text-muted/15" />
          <div className="h-4 w-20 rounded-full bg-clay-text-muted/20" />
        </div>
      ))}
    </div>

    <div className="mt-4 flex items-center justify-between border-t border-clay-text-muted/10 pt-3">
      <div className="h-3.5 w-36 rounded-full bg-clay-text-muted/10" />
      <div className="h-8 w-28 rounded-full bg-clay-primary/25" />
    </div>
  </Card>
);
