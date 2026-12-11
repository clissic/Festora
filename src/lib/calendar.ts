import { eventInstant, parseIsoDate } from './expiry';

function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function calendarLinks(input: {
  title: string;
  eventDate: string;
  eventTime: string;
  timeZone: string;
  place: string;
}): { google: string; ics: string } | null {
  const start = eventInstant(input.eventDate, input.eventTime || '00:00', input.timeZone);
  const parsed = parseIsoDate(input.eventDate);
  if (!start || !parsed) return null;
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const details = encodeURIComponent(input.place);
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(input.title)}&dates=${stamp(start)}/${stamp(end)}&location=${details}&ctz=${encodeURIComponent(input.timeZone)}`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Festora//ES',
    'BEGIN:VEVENT',
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${input.title.replace(/\n/g, ' ')}`,
    `LOCATION:${input.place.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  return { google, ics };
}
