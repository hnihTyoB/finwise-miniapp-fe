import React, { useEffect, useState } from "react";
import { Input, InputProps } from "@/components/ui/Input";
import { useI18n } from "@/i18n";
import { formatVietnameseDateInputValue } from "@/lib/date-format";

type LocalizedDateInputType = "date" | "datetime-local";

export interface LocalizedDateInputProps extends Omit<InputProps, "type"> {
  type?: LocalizedDateInputType;
}

function stringValue(value: LocalizedDateInputProps["value"] | LocalizedDateInputProps["defaultValue"]): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export const LocalizedDateInput = React.forwardRef<HTMLInputElement, LocalizedDateInputProps>(
  ({ type = "date", value, defaultValue, onChange, placeholder, ...props }, ref) => {
    const { locale, intlLocale } = useI18n();
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(() => stringValue(defaultValue));
    const rawValue = isControlled ? stringValue(value) : uncontrolledValue;
    const isVietnamese = locale === "vi";
    const includeTime = type === "datetime-local";

    useEffect(() => {
      if (!isControlled) setUncontrolledValue(stringValue(defaultValue));
    }, [defaultValue, isControlled]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) setUncontrolledValue(event.target.value);
      onChange?.(event);
    };

    return (
      <Input
        {...props}
        ref={ref}
        type={type}
        value={value}
        defaultValue={defaultValue}
        lang={intlLocale}
        placeholder={placeholder || (includeTime ? "DD/MM/YYYY HH:mm" : "DD/MM/YYYY")}
        displayValue={isVietnamese
          ? formatVietnameseDateInputValue(rawValue, includeTime)
          : undefined}
        onChange={handleChange}
      />
    );
  },
);

LocalizedDateInput.displayName = "LocalizedDateInput";
