import {
  format,
  parse,
  addDays,
  differenceInCalendarDays,
  startOfWeek,
  isSameDay as dfnsIsSameDay,
} from 'date-fns';

/** Local calendar day as YYYY-MM-DD. */
export function todayStr(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd');
}

export function parseDay(s: string): Date {
  return parse(s, 'yyyy-MM-dd', new Date());
}

export function addDaysStr(s: string, n: number): string {
  return todayStr(addDays(parseDay(s), n));
}

export function daysBetween(a: string, b: string): number {
  return differenceInCalendarDays(parseDay(b), parseDay(a));
}

export function isSameDayStr(a: string, b: string): boolean {
  return dfnsIsSameDay(parseDay(a), parseDay(b));
}

/** Monday-based week id (the YYYY-MM-DD of that week's Monday). */
export function weekId(s: string = todayStr()): string {
  return todayStr(startOfWeek(parseDay(s), { weekStartsOn: 1 }));
}

export function weekdayShort(s: string): string {
  return format(parseDay(s), 'EEE');
}

export function prettyDate(s: string): string {
  return format(parseDay(s), 'MMM d');
}

/** The last `n` days (oldest → newest), inclusive of today. */
export function lastNDays(n: number, end: string = todayStr()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDaysStr(end, -i));
  return out;
}
