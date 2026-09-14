import React from "react";

export const TransactionSkeleton: React.FC = () => (
  <div className="animate-pulse rounded-clay border border-clay-highlight/40 bg-clay-surface p-4 shadow-clay-raised">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 flex-1">
        <div className="h-12 w-12 rounded-clay bg-clay-primary/15 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/5 rounded-full bg-clay-primary/15" />
          <div className="h-3.5 w-2/5 rounded-full bg-clay-primary/10" />
        </div>
      </div>
      <div className="h-5 w-20 rounded-full bg-clay-primary/20 shrink-0" />
    </div>
  </div>
);
