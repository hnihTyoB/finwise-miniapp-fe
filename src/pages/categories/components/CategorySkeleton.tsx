import React from "react";
import { Card } from "@/components/ui/Card";

export const CategorySkeleton: React.FC<{ nested?: boolean }> = ({ nested = false }) => (
  <div className={nested ? "ml-5 border-l-2 border-clay-border/40 pl-3" : ""}>
    <Card className="flex animate-pulse items-center gap-3 !rounded-clay p-4">
      <div className="h-11 w-11 shrink-0 rounded-clay-sm bg-clay-text-muted/15" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/5 rounded-full bg-clay-text-muted/15" />
        <div className="h-3 w-3/5 rounded-full bg-clay-text-muted/10" />
      </div>
      <div className="h-7 w-16 rounded-full bg-clay-text-muted/10" />
    </Card>
  </div>
);
