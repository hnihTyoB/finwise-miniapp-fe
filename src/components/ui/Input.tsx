import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

    return (
      <div className="flex flex-col gap-2 w-full">
        {label && (
          <label htmlFor={inputId} className="font-nunito font-semibold text-sm text-clay-text px-1">
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={`
            bg-clay-bg text-clay-text font-nunito text-base px-4 py-3 
            rounded-clay-sm shadow-clay-pressed border border-transparent
            transition-all duration-150 ease-in-out placeholder-clay-text-muted/65
            focus:outline-none focus:border-clay-primary focus:ring-2 focus:ring-clay-primary/20
            disabled:opacity-60 disabled:cursor-not-allowed
            ${error ? "border-clay-expense focus:border-clay-expense focus:ring-clay-expense/20" : ""}
            ${className}
          `}
          {...props}
        />
        {error && (
          <span className="font-nunito text-xs text-clay-expense px-1">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
