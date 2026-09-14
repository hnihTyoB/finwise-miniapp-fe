const VIETNAMESE_LOCALE_PATTERN = /^vi(?:-|$)/i;

const DEFAULT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
};

const DATE_OPTION_KEYS: ReadonlyArray<keyof Intl.DateTimeFormatOptions> = [
  "weekday",
  "era",
  "year",
  "month",
  "day",
  "dateStyle",
];

const TIME_OPTION_KEYS: ReadonlyArray<keyof Intl.DateTimeFormatOptions> = [
  "hour",
  "minute",
  "second",
  "timeStyle",
];

export function normalizeDateTimeFormatOptions(
  locale: string,
  options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatOptions {
  const normalized = options ? { ...options } : { ...DEFAULT_DATE_OPTIONS };
  const hasDateOptions = DATE_OPTION_KEYS.some((key) => normalized[key] !== undefined);
  const hasTimeOptions = TIME_OPTION_KEYS.some((key) => normalized[key] !== undefined);

  if (!hasDateOptions && !hasTimeOptions) {
    return { ...DEFAULT_DATE_OPTIONS };
  }

  if (!VIETNAMESE_LOCALE_PATTERN.test(locale) || normalized.dateStyle) {
    return normalized;
  }

  // Vietnamese dates consistently use day/month/year, with numeric date parts.
  if (normalized.day !== undefined) normalized.day = "2-digit";
  if (normalized.month !== undefined) normalized.month = "2-digit";
  if (normalized.year !== undefined) normalized.year = "numeric";

  return normalized;
}

export function formatVietnameseDateInputValue(
  value: string,
  includeTime = false,
): string {
  const pattern = includeTime
    ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/
    : /^(\d{4})-(\d{2})-(\d{2})$/;
  const match = pattern.exec(value);

  if (!match) return "";

  const [, year, month, day, hour, minute] = match;
  return `${day}/${month}/${year}${includeTime ? ` ${hour}:${minute}` : ""}`;
}
