import React from "react";

export const NotificationSkeleton: React.FC = () => (
  <div className="animate-pulse rounded-clay-lg border border-clay-highlight/30 bg-clay-surface p-4 shadow-clay-raised" aria-hidden="true">
    <div className="flex gap-3"><div className="h-11 w-11 rounded-clay-sm bg-clay-bg shadow-clay-pressed" /><div className="flex-1 space-y-3"><div className="h-5 w-24 rounded-full bg-clay-bg shadow-clay-pressed" /><div className="h-5 w-3/4 rounded-full bg-clay-bg shadow-clay-pressed" /><div className="h-4 w-full rounded-full bg-clay-bg shadow-clay-pressed" /></div></div>
  </div>
);

