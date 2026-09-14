import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  endAdornment?: React.ReactNode;
  displayValue?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, endAdornment, displayValue, className = "", id, placeholder, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;

    return (
      <div className="flex flex-col gap-2 w-full">
        {label && (
          <label htmlFor={inputId} className="font-nunito font-semibold text-sm text-clay-text px-1">
            {label}
          </label>
        )}
        <div className="relative w-full">
          <input
            id={inputId}
            ref={ref}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`
              w-full bg-clay-bg text-clay-text font-nunito text-base px-4 py-3
              rounded-clay-sm shadow-clay-pressed border border-transparent
              transition-all duration-200 ease-in-out placeholder-clay-text-muted/65
              focus:outline-none focus:border-clay-primary focus:ring-2 focus:ring-clay-primary/20
              disabled:opacity-60 disabled:cursor-not-allowed
              ${endAdornment ? "pr-12" : ""}
              ${displayValue !== undefined ? "finwise-localized-date" : ""}
              ${error ? "border-clay-expense focus:border-clay-expense focus:ring-clay-expense/20" : ""}
              ${className}
            `}
            placeholder={placeholder}
            {...props}
          />
          {displayValue !== undefined && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-4 right-12 flex items-center font-nunito text-base ${
                displayValue ? "text-clay-text" : "text-clay-text-muted/65"
              } ${props.disabled ? "opacity-60" : ""}`}
            >
              {displayValue || placeholder}
            </span>
          )}
          {endAdornment && (
            <div className="absolute inset-y-0 right-3 flex items-center">
              {endAdornment}
            </div>
          )}
        </div>
        {error && (
          <span id={errorId} className="font-nunito text-xs text-clay-expense px-1">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
