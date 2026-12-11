function tzOffset(date: Date, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = Object.fromEntries(
    fmt
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  let hour = Number(parts.hour);
  let day = Number(parts.day);
  if (hour === 24) {
    hour = 0;
    day += 1;
  }
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, day, hour, Number(parts.minute), Number(parts.second));
  return asUtc - date.getTime();
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function addCalendarDays(year: number, month: number, day: number, days: number): { year: number; month: number; day: number } {
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { year, month, day };
}

export function zonedLocalToUtc(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const first = tzOffset(new Date(guess), timeZone);
  const utc = guess - first;
  const second = tzOffset(new Date(utc), timeZone);
  return new Date(guess - second);
}

/** El acceso público cierra al empezar el día 91 posterior a la fecha del evento. */
export function publicClosesAt(eventDate: string, timeZone: string): Date | null {
  const parsed = parseIsoDate(eventDate);
  if (!parsed || !isValidTimeZone(timeZone)) return null;
  const closing = addCalendarDays(parsed.year, parsed.month, parsed.day, 91);
  return zonedLocalToUtc(closing.year, closing.month, closing.day, 0, 0, timeZone);
}

export function lastPublicDay(eventDate: string, timeZone: string): { year: number; month: number; day: number } | null {
  const parsed = parseIsoDate(eventDate);
  if (!parsed || !isValidTimeZone(timeZone)) return null;
  return addCalendarDays(parsed.year, parsed.month, parsed.day, 90);
}

export function isPubliclyActive(eventDate: string, timeZone: string, at: Date): boolean {
  const closes = publicClosesAt(eventDate, timeZone);
  if (!closes) return false;
  return at.getTime() < closes.getTime();
}

export function formatLastPublicDay(eventDate: string, timeZone: string): string | null {
  const day = lastPublicDay(eventDate, timeZone);
  if (!day) return null;
  const noon = zonedLocalToUtc(day.year, day.month, day.day, 12, 0, timeZone);
  return new Intl.DateTimeFormat('es-UY', { day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(noon);
}

export function eventInstant(eventDate: string, eventTime: string, timeZone: string): Date | null {
  const parsed = parseIsoDate(eventDate);
  if (!parsed || !isValidTimeZone(timeZone)) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(eventTime);
  const hour = match ? Number(match[1]) : 0;
  const minute = match ? Number(match[2]) : 0;
  if (hour > 23 || minute > 59) return null;
  return zonedLocalToUtc(parsed.year, parsed.month, parsed.day, hour, minute, timeZone);
}
