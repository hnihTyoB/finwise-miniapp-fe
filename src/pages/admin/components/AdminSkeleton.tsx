import React from 'react';

export const AdminSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-4" role="status" aria-live="polite">
    {Array.from({ length: rows }, (_, index) => (
      <div
        key={index}
        className="h-28 animate-pulse rounded-clay-lg bg-clay-surface shadow-clay-pressed"
      />
    ))}
  </div>
);
