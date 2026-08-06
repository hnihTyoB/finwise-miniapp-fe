import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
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
    primary: "bg-clay-primary text-white border-2 border-clay-primary-dark/30 hover:bg-clay-primary/95 shadow-clay-raised active:shadow-clay-pressed active:translate-y-[2px]",
    secondary: "bg-clay-surface text-clay-text border-2 border-clay-text/10 hover:bg-clay-surface/90 shadow-clay-raised active:shadow-clay-pressed active:translate-y-[2px]",
    ghost: "bg-transparent text-clay-text hover:bg-clay-surface/50 active:translate-y-[1px]",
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
        inline-flex items-center justify-center font-baloo font-semibold text-lg px-6 py-2.5 
        transition-all duration-150 ease-in-out focus:outline-none select-none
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
