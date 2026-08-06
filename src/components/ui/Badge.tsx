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
  // Pastel backgrounds and corresponding dark text colors
  const typeStyles = {
    primary: "bg-[#EBE9FE] text-[#5B21B6] border border-[#D9D6FE]",
    income: "bg-[#E6FDF5] text-[#059669] border border-[#C6F6E5]",
    expense: "bg-[#FFF1F2] text-[#E11D48] border border-[#FFE4E6]",
    warning: "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]",
    info: "bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]",
  };

  return (
    <span
      className={`
        inline-flex items-center px-3 py-1 font-nunito font-bold text-xs rounded-full 
        ${typeStyles[type]}
        ${className}
      `}
      {...props}
    >
      {children}
    </span>
  );
};
