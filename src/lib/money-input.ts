export const positiveAmountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

export function formatMoneyInput(value: string, locale: string): string {
  if (!value) return value;
  const [integerPart, decimalPart] = value.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

export function parseMoneyInput(value: string, locale: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return "";

  const { group, decimal } = getNumberSeparators(locale);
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

export function toLocalDate(value?: string): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function toLocalDateTime(value?: string): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
