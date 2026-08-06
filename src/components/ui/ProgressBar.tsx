import React from "react";
import { BadgeType } from "./Badge";

export interface ProgressBarProps {
  value: number; // 0 to 100
  type?: BadgeType;
  height?: string; // Tailwind height class, e.g. "h-4"
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  type = "primary",
  height = "h-4.5",
  className = "",
}) => {
  // Cap value between 0 and 100
  const percentage = Math.max(0, Math.min(100, value));

  // Gradient styles corresponding to semantic types
  const gradientStyles = {
    primary: "bg-gradient-to-r from-[#A78BFA] to-[#8B7CF6] border-r border-white/30",
    income: "bg-gradient-to-r from-[#6EE7B7] to-[#34D399] border-r border-white/30",
    expense: "bg-gradient-to-r from-[#FDA4AF] to-[#FB7185] border-r border-white/30",
    warning: "bg-gradient-to-r from-[#FDE047] to-[#FBBF24] border-r border-white/30",
    info: "bg-gradient-to-r from-[#93C5FD] to-[#60A5FA] border-r border-white/30",
  };

  return (
    <div className={`w-full flex flex-col gap-1.5 ${className}`}>
      <div
        className={`
          w-full bg-clay-bg rounded-full shadow-clay-pressed overflow-hidden p-0.5 border border-clay-text/5
          ${height}
        `}
      >
        <div
          className={`
            h-full rounded-full transition-all duration-300 ease-out shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.15)]
            ${gradientStyles[type]}
          `}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
