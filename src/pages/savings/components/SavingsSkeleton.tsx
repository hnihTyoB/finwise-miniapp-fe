import React from 'react';

export const SavingsSkeleton: React.FC = () => (
  <div className="animate-pulse rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-4 sm:p-5 shadow-clay-raised flex flex-col gap-3.5">
    {/* Header */}
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 flex-1">
        <div className="h-10 w-10 rounded-full bg-clay-primary/15 shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="h-4 w-3/5 rounded-full bg-clay-primary/20" />
          <div className="h-3 w-2/5 rounded-full bg-clay-primary/10" />
        </div>
      </div>
      <div className="h-6 w-20 rounded-full bg-clay-primary/15" />
    </div>

    {/* Financial Amount Box */}
    <div className="rounded-clay-sm bg-clay-bg/70 p-3 border border-clay-highlight/30 grid grid-cols-2 gap-2">
      <div className="space-y-1">
        <div className="h-2.5 w-16 rounded-full bg-clay-primary/10" />
        <div className="h-5 w-28 rounded-full bg-clay-primary/20" />
      </div>
      <div className="space-y-1">
        <div className="h-2.5 w-16 rounded-full bg-clay-primary/10" />
        <div className="h-4 w-20 rounded-full bg-clay-primary/15" />
      </div>
    </div>

    {/* Progress Bar Skeleton */}
    <div className="space-y-1.5">
      <div className="flex justify-between">
        <div className="h-3 w-24 rounded-full bg-clay-primary/10" />
        <div className="h-3 w-10 rounded-full bg-clay-primary/15" />
      </div>
      <div className="h-2.5 w-full rounded-full bg-clay-primary/15" />
    </div>

    {/* Footer info */}
    <div className="pt-2 border-t border-clay-text-muted/10 flex justify-between">
      <div className="h-3 w-28 rounded-full bg-clay-primary/10" />
      <div className="h-3 w-20 rounded-full bg-clay-primary/15" />
    </div>
  </div>
);
