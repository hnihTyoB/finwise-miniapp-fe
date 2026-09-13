import React from "react";
import { ChevronDownIcon } from "./icons";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({
    label,
    options,
    error,
    className = "",
    id,
    ...props
  }, ref) => {
    const generatedId = React.useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;

    return (
      <div className="flex flex-col gap-2 w-full relative">
        {label && (
          <label htmlFor={selectId} className="font-nunito font-semibold text-sm text-clay-text px-1">
            {label}
          </label>
        )}
        <div className="relative w-full">
          <select
            id={selectId}
            ref={ref}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`
              w-full bg-clay-bg text-clay-text font-nunito text-base px-4 py-3 pr-10
              rounded-clay-sm shadow-clay-pressed border border-transparent appearance-none
              transition-all duration-150 ease-in-out
              focus:outline-none focus:border-clay-primary focus:ring-2 focus:ring-clay-primary/20
              disabled:opacity-60 disabled:cursor-not-allowed
              ${error ? "border-clay-expense focus:border-clay-expense focus:ring-clay-expense/20" : ""}
              ${className}
            `}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} className="bg-clay-surface text-clay-text">
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-clay-text-muted">
            <ChevronDownIcon size={16} />
          </div>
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

Select.displayName = "Select";
