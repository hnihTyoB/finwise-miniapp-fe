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
  height = "h-4",
  className = "",
}) => {
  // Keep malformed API values from producing an invalid inline width.
  const normalizedValue = Number.isFinite(value) ? value : 0;
  const percentage = Math.max(0, Math.min(100, normalizedValue));

  // Gradient styles corresponding to semantic types
  const gradientStyles = {
    primary: "bg-gradient-to-r from-clay-primary-soft to-clay-primary border-r border-clay-highlight/30",
    income: "bg-gradient-to-r from-clay-income-soft to-clay-income border-r border-clay-highlight/30",
    expense: "bg-gradient-to-r from-clay-expense-soft to-clay-expense border-r border-clay-highlight/30",
    warning: "bg-gradient-to-r from-clay-warning-soft to-clay-warning border-r border-clay-highlight/30",
    info: "bg-gradient-to-r from-clay-info-soft to-clay-info border-r border-clay-highlight/30",
  };

  return (
    <div className={`w-full flex flex-col gap-1.5 ${className}`}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        className={`
          w-full bg-clay-bg rounded-full shadow-clay-pressed overflow-hidden p-0.5 border border-clay-text/5
          ${height}
        `}
      >
        <div
          className={`
            h-full rounded-full transition-all duration-300 ease-out shadow-clay-progress
            ${gradientStyles[type]}
          `}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
