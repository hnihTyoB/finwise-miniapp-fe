import { instantToBusinessDate, instantToBusinessDateTimeInput, todayInBusinessTime } from "./business-time";

export const positiveAmountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

export function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

export function normalizeAmountInput(amount?: string, currency?: string): string {
  if (!amount) return "";
  const trimmed = amount.trim();
  const isVnd = currency?.trim()?.toUpperCase() === "VND";
  if (isVnd || trimmed.endsWith(".00")) {
    const num = Number(trimmed);
    if (Number.isFinite(num) && (isVnd || num % 1 === 0)) {
      return String(Math.trunc(num));
    }
  }
  return trimmed;
}

export function formatMoneyInput(value: string, locale: string, currency?: string): string {
  if (!value) return value;
  const isVnd = currency?.trim()?.toUpperCase() === "VND";
  const [integerPart, decimalPart] = value.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);
  if (isVnd) {
    return groupedInteger;
  }
  return `${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

export const formatAmountInput = formatMoneyInput;

export function parseMoneyInput(value: string, locale: string, currency?: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return "";

  const isVnd = currency?.trim()?.toUpperCase() === "VND";
  const { group, decimal } = getNumberSeparators(locale);

  if (isVnd) {
    const integerDigits = trimmedValue.split(group).join("").replace(/\D/g, "").slice(0, 16);
    const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || (integerDigits.length > 0 ? "0" : "");
    return normalizedInteger;
  }

  let integerDisplay = trimmedValue;
  let decimalDisplay: string | undefined;

  if (trimmedValue.includes(decimal)) {
    [integerDisplay, decimalDisplay] = trimmedValue.split(group).join("").split(decimal, 2);
  } else if (/^\d+[.,]\d{0,2}$/.test(trimmedValue)) {
    const separatorIndex = Math.max(trimmedValue.lastIndexOf("."), trimmedValue.lastIndexOf(","));
    integerDisplay = trimmedValue.slice(0, separatorIndex);
    decimalDisplay = trimmedValue.slice(separatorIndex + 1);
  } else {
    integerDisplay = trimmedValue.split(group).join("");
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);
  return `${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

export const parseAmountInput = parseMoneyInput;

export function toLocalDate(value?: string): string {
  if (!value) return todayInBusinessTime();
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : instantToBusinessDate(value);
}

export function toLocalDateTime(value?: string): string {
  return instantToBusinessDateTimeInput(value);
}
