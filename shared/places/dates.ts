// Date helpers for civic dates set by law. Dates are UTC midnight of the local day.

export type CivicDate = {
  title: string; description: string; date: Date; time?: string; type: string; url: string; jurisdiction: string; isNational?: boolean;
};

export const day = (year: number, month: number, date: number) => new Date(Date.UTC(year, month - 1, date));

export function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const first = day(year, month, 1).getUTCDay();
  return day(year, month, 1 + (weekday - first + 7) % 7 + 7 * (n - 1));
}

export function lastWeekday(year: number, month: number, weekday: number): Date {
  const last = day(year, month + 1, 0);
  return day(year, month, last.getUTCDate() - (last.getUTCDay() - weekday + 7) % 7);
}

/** Gregorian Easter Sunday (anonymous Gregorian algorithm). */
export function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), date = ((h + l - 7 * m + 114) % 31) + 1;
  return day(year, month, date);
}

export const shift = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

/** A legal holiday set by a place's own law. */
export const holiday = (jurisdiction: string, title: string, date: Date, description: string, url: string): CivicDate => ({
  title, description, date, type: "Holiday", url, jurisdiction,
});
