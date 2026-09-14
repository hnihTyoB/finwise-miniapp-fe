import React from "react";

export const WalletSkeleton: React.FC = () => (
  <div className="animate-pulse rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-4 shadow-clay-raised">
    <div className="flex items-center gap-3">
      <div className="h-14 w-14 rounded-clay bg-clay-primary/15" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/5 rounded-full bg-clay-primary/15" />
        <div className="h-6 w-3/5 rounded-full bg-clay-primary/20" />
        <div className="h-3 w-4/5 rounded-full bg-clay-primary/10" />
      </div>
    </div>
  </div>
);
