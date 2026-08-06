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
    primary: "bg-[#EBE9FE] text-[#8B7CF6] border border-[#D9D6FE]/50",
    income: "bg-[#E6FDF5] text-[#34D399] border border-[#C6F6E5]/50",
    expense: "bg-[#FFF1F2] text-[#FB7185] border border-[#FFE4E6]/50",
    warning: "bg-[#FEF3C7] text-[#FBBF24] border border-[#FDE68A]/50",
    info: "bg-[#EFF6FF] text-[#60A5FA] border border-[#DBEAFE]/50",
  };

  const sizeStyles = {
    sm: "w-10 h-10 rounded-clay-sm text-sm",
    md: "w-12 h-12 rounded-clay text-base",
    lg: "w-16 h-16 rounded-clay-lg text-2xl",
  };

  return (
    <div
      className={`
        inline-flex items-center justify-center shadow-clay-raised border-white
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
