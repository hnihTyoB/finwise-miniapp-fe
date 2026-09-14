import React from "react";

export type BadgeType = "primary" | "income" | "expense" | "warning" | "info";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  type?: BadgeType;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  type = "primary",
  className = "",
  ...props
}) => {
  const typeStyles = {
    primary: "bg-clay-badge-primary-bg text-clay-badge-primary-text border border-clay-badge-primary-border",
    income: "bg-clay-badge-income-bg text-clay-badge-income-text border border-clay-badge-income-border",
    expense: "bg-clay-badge-expense-bg text-clay-badge-expense-text border border-clay-badge-expense-border",
    warning: "bg-clay-badge-warning-bg text-clay-badge-warning-text border border-clay-badge-warning-border",
    info: "bg-clay-badge-info-bg text-clay-badge-info-text border border-clay-badge-info-border",
  };

  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5 font-nunito font-bold text-xs rounded-full 
        ${typeStyles[type]}
        ${className}
      `}
      {...props}
    >
      {children}
    </span>
  );
};
