import { describe, it, expect } from 'vitest';
import { calendarUrlIssue, isCalendarContent, readCalendarCache } from '@/lib/calendar-source';

describe('calendar source safety', () => {
  it('rejects a Google page rather than silently importing it as an empty calendar', () => {
    expect(calendarUrlIssue('https://calendar.google.com/calendar/u/0?cid=test')).toBe('page');
    expect(isCalendarContent('<html>Google Calendar</html>')).toBe(false);
  });
  it('accepts a real ICS response and feed URL', () => {
    expect(calendarUrlIssue('https://calendar.google.com/calendar/ical/test/private-token/basic.ics')).toBeNull();
    expect(isCalendarContent('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n')).toBe(true);
  });
  it('never restores another calendar or legacy unscoped cache', () => {
    const events = [{ id: 'one', title: 'Meeting', start: '2026-12-12T10:00:00Z' }];
    const raw = JSON.stringify({ source: 'feed-a', events });
    expect(readCalendarCache(raw, 'feed-a')).toEqual(events);
    expect(readCalendarCache(raw, 'feed-b')).toEqual([]);
    expect(readCalendarCache(JSON.stringify(events), 'feed-b')).toEqual([]);
    expect(readCalendarCache(null, 'feed-b')).toEqual([]);
  });
});
