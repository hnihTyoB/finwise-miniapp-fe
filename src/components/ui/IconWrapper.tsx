import React from "react";
import { BadgeType } from "./Badge";

export interface IconWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: BadgeType;
  size?: "sm" | "md" | "lg";
}

export const IconWrapper: React.FC<IconWrapperProps> = ({
  children,
  type = "primary",
  size = "md",
  className = "",
  ...props
}) => {
  const typeStyles = {
    primary: "bg-clay-badge-primary-bg text-clay-primary border border-clay-badge-primary-border/50",
    income: "bg-clay-badge-income-bg text-clay-income border border-clay-badge-income-border/50",
    expense: "bg-clay-badge-expense-bg text-clay-expense border border-clay-badge-expense-border/50",
    warning: "bg-clay-badge-warning-bg text-clay-warning border border-clay-badge-warning-border/50",
    info: "bg-clay-badge-info-bg text-clay-info border border-clay-badge-info-border/50",
  };

  const sizeStyles = {
    sm: "w-10 h-10 rounded-clay-sm text-sm",
    md: "w-12 h-12 rounded-clay text-base",
    lg: "w-16 h-16 rounded-clay-lg text-2xl",
  };

  return (
    <div
      className={`
        inline-flex items-center justify-center shadow-clay-raised
        transition-all duration-200 ease-in-out hover:scale-105
        ${typeStyles[type]}
        ${sizeStyles[size]}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};
