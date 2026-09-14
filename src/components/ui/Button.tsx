import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  shape?: "clay" | "pill";
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  shape = "clay",
  fullWidth = false,
  className = "",
  disabled,
  ...props
}) => {
  // Styles for different variants
  const variantStyles = {
    primary: "bg-clay-primary text-clay-on-primary border-2 border-clay-primary-dark/30 hover:bg-clay-primary/95 shadow-clay-raised active:shadow-clay-pressed active:translate-y-[2px]",
    secondary: "bg-clay-surface text-clay-text border-2 border-clay-text/10 hover:bg-clay-surface/90 shadow-clay-raised active:shadow-clay-pressed active:translate-y-[2px]",
    ghost: "bg-transparent text-clay-text hover:bg-clay-surface/50 active:translate-y-[1px]",
    danger: "bg-clay-expense text-white border-2 border-clay-expense/30 hover:bg-clay-expense/90 shadow-clay-raised active:shadow-clay-pressed active:translate-y-[2px]",
  };

  // Border radius shapes
  const shapeStyles = {
    clay: "rounded-clay",
    pill: "rounded-full",
  };

  const disabledStyles = disabled
    ? "opacity-50 cursor-not-allowed transform-none shadow-none pointer-events-none"
    : "cursor-pointer";

  const widthStyle = fullWidth ? "w-full" : "";

  return (
    <button
      className={`
        inline-flex items-center justify-center font-baloo font-semibold text-sm sm:text-base px-4 sm:px-5 py-2 sm:py-2.5 
        transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35 select-none
        ${variantStyles[variant]}
        ${shapeStyles[shape]}
        ${disabledStyles}
        ${widthStyle}
        ${className}
      `}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};
