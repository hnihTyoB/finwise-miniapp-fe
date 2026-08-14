import React from "react";
import { Card } from "@/components/ui/Card";

export const TransferSkeleton: React.FC = () => (
  <Card className="flex animate-pulse items-center gap-3 p-4" aria-hidden="true">
    <div className="h-12 w-12 shrink-0 rounded-clay-sm bg-clay-primary/15 shadow-clay-pressed" />
    <div className="flex flex-1 flex-col gap-2">
      <div className="h-4 w-2/3 rounded-full bg-clay-text-muted/15" />
      <div className="h-3 w-1/2 rounded-full bg-clay-text-muted/10" />
    </div>
    <div className="h-5 w-20 rounded-full bg-clay-warning/20" />
  </Card>
);
