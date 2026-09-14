import { normalizeDateTimeFormatOptions } from '@/lib/date-format';

export const BUSINESS_TIME_ZONE = 'Asia/Ho_Chi_Minh' as const;

function zonedParts(instant: Date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIME_ZONE,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(instant).map((part) => [part.type, part.value]),
  );
}

export function todayInBusinessTime(): string {
  const parts = zonedParts(new Date());
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function instantToBusinessDate(value: string | Date): string {
  const parts = zonedParts(value instanceof Date ? value : new Date(value));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function instantToBusinessDateTimeInput(value?: string | Date): string {
  const parts = zonedParts(value ? (value instanceof Date ? value : new Date(value)) : new Date());
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function businessWallTimeToIso(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) throw new Error('Datetime must use YYYY-MM-DDTHH:mm format');
  const [year, month, day] = match[1].split('-').map(Number);
  const [hour, minute] = match[2].split(':').map(Number);
  const second = Number(match[3] ?? 0);
  const wallClockUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let candidate = new Date(wallClockUtc);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = zonedParts(candidate);
    const representedAsUtc = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour), Number(parts.minute), Number(parts.second),
    );
    candidate = new Date(candidate.getTime() + wallClockUtc - representedAsUtc);
  }
  return candidate.toISOString();
}

export function businessDateStartIso(date: string): string {
  return businessWallTimeToIso(`${date}T00:00`);
}

export function addCalendarDays(date: string, amount: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + amount));
  return result.toISOString().slice(0, 10);
}

export function formatBusinessDate(date: string, locale: string, options?: Intl.DateTimeFormatOptions) {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    ...normalizeDateTimeFormatOptions(locale, options),
  })
    .format(new Date(Date.UTC(year, month - 1, day)));
}
