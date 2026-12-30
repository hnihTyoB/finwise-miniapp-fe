import React, { useCallback, useEffect, useRef, useState } from "react";
import { Input, InputProps } from "@/components/ui/Input";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { addCalendarDays } from "@/lib/business-time";
import { formatVietnameseDateInputValue } from "@/lib/date-format";

type LocalizedDateInputType = "date" | "datetime-local";

export interface LocalizedDateInputProps extends Omit<InputProps, "type"> {
  type?: LocalizedDateInputType;
  showDayStepper?: boolean;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function stringValue(value: LocalizedDateInputProps["value"] | LocalizedDateInputProps["defaultValue"]): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export const LocalizedDateInput = React.forwardRef<HTMLInputElement, LocalizedDateInputProps>(
  (
    {
      type = "date",
      showDayStepper = false,
      value,
      defaultValue,
      onChange,
      placeholder,
      label,
      error,
      id,
      min,
      max,
      disabled,
      className = "",
      ...props
    },
    ref,
  ) => {
    const { locale, intlLocale, t } = useI18n();
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const internalRef = useRef<HTMLInputElement | null>(null);

    const setRefs = useCallback(
      (node: HTMLInputElement | null) => {
        internalRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(() => stringValue(defaultValue));
    const rawValue = isControlled ? stringValue(value) : uncontrolledValue;
    const isVietnamese = locale === "vi";
    const includeTime = type === "datetime-local";
    const canShowStepper = showDayStepper && type === "date";

    useEffect(() => {
      if (!isControlled) setUncontrolledValue(stringValue(defaultValue));
    }, [defaultValue, isControlled]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) setUncontrolledValue(event.target.value);
      onChange?.(event);
    };

    const hasValidDate = ISO_DATE_PATTERN.test(rawValue);
    const minDate = typeof min === "string" && ISO_DATE_PATTERN.test(min) ? min : undefined;
    const maxDate = typeof max === "string" && ISO_DATE_PATTERN.test(max) ? max : undefined;
    const prevDate = hasValidDate ? addCalendarDays(rawValue, -1) : null;
    const nextDate = hasValidDate ? addCalendarDays(rawValue, 1) : null;

    const isPrevDisabled = Boolean(disabled) || !prevDate || (minDate !== undefined && prevDate < minDate);
    const isNextDisabled = Boolean(disabled) || !nextDate || (maxDate !== undefined && nextDate > maxDate);

    const handleStepDay = (delta: -1 | 1) => {
      const targetDate = delta === -1 ? prevDate : nextDate;
      if (!targetDate) return;
      if (delta === -1 && isPrevDisabled) return;
      if (delta === 1 && isNextDisabled) return;

      const inputEl = internalRef.current;
      if (!inputEl) return;

      const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      valueSetter?.call(inputEl, targetDate);
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    };

    if (!canShowStepper) {
      return (
        <Input
          {...props}
          id={inputId}
          ref={setRefs}
          type={type}
          label={label}
          error={error}
          value={value}
          defaultValue={defaultValue}
          min={min}
          max={max}
          disabled={disabled}
          className={className}
          lang={intlLocale}
          placeholder={placeholder || (includeTime ? "DD/MM/YYYY HH:mm" : "DD/MM/YYYY")}
          displayValue={isVietnamese ? formatVietnameseDateInputValue(rawValue, includeTime) : undefined}
          onChange={handleChange}
        />
      );
    }

    const stepperButtonClass =
      "flex w-12 shrink-0 items-center justify-center rounded-clay-sm bg-clay-surface border border-clay-highlight/50 text-clay-text shadow-clay-raised hover:bg-clay-primary/10 hover:text-clay-primary hover:shadow-clay-hover active:scale-95 active:shadow-clay-pressed transition-all duration-200 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/50 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-clay-surface disabled:hover:text-clay-text disabled:hover:shadow-clay-raised disabled:active:scale-100";

    return (
      <div className="flex flex-col gap-2 w-full">
        {label && (
          <label htmlFor={inputId} className="font-nunito font-semibold text-sm text-clay-text px-1">
            {label}
          </label>
        )}
        <div className="flex items-stretch gap-2 w-full">
          <button
            type="button"
            onClick={() => handleStepDay(-1)}
            disabled={isPrevDisabled}
            aria-label={t("common.previousDay")}
            title={t("common.previousDay")}
            className={stepperButtonClass}
          >
            <ChevronLeftIcon size={18} aria-hidden="true" />
          </button>
          <div className="flex-1 min-w-0">
            <Input
              {...props}
              id={inputId}
              ref={setRefs}
              type="date"
              value={value}
              defaultValue={defaultValue}
              min={min}
              max={max}
              disabled={disabled}
              lang={intlLocale}
              placeholder={placeholder || "DD/MM/YYYY"}
              displayValue={isVietnamese ? formatVietnameseDateInputValue(rawValue, false) : undefined}
              onChange={handleChange}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className={`${error ? "border-clay-expense focus:border-clay-expense focus:ring-clay-expense/20" : ""} ${className}`}
            />
          </div>
          <button
            type="button"
            onClick={() => handleStepDay(1)}
            disabled={isNextDisabled}
            aria-label={t("common.nextDay")}
            title={t("common.nextDay")}
            className={stepperButtonClass}
          >
            <ChevronRightIcon size={18} aria-hidden="true" />
          </button>
        </div>
        {error && (
          <span id={errorId} className="font-nunito text-xs text-clay-expense px-1">
            {error}
          </span>
        )}
      </div>
    );
  },
);

LocalizedDateInput.displayName = "LocalizedDateInput";
