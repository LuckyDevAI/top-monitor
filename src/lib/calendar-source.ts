import type { CalendarEventItem } from './top-monitor-types';

/** A web calendar page cannot be used as an iCalendar feed. */
export function calendarUrlIssue(value: string): 'empty' | 'page' | 'invalid' | null {
  if (!value.trim()) return 'empty';
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol)) return 'invalid';
    if (url.hostname === 'calendar.google.com' && !url.pathname.endsWith('.ics')) return 'page';
    return null;
  } catch { return 'invalid'; }
}

export function isCalendarContent(value: string): boolean {
  return /^BEGIN:VCALENDAR\s*$/m.test(value.replace(/\r/g, '')) && /^END:VCALENDAR\s*$/m.test(value.replace(/\r/g, ''));
}

export function readCalendarCache(raw: string | null, source: string): CalendarEventItem[] {
  try {
    const cached: unknown = JSON.parse(raw ?? 'null');
    if (!cached || typeof cached !== 'object') return [];
    const entry = cached as { source?: unknown; events?: unknown };
    if (entry.source !== source || !Array.isArray(entry.events)) return [];
    return entry.events.filter((event): event is CalendarEventItem => Boolean(event) && typeof event === 'object' && typeof event.id === 'string' && typeof event.title === 'string' && typeof event.start === 'string');
  } catch { return []; }
}
