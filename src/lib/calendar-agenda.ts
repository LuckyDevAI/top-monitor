import type { CalendarAgendaDays, CalendarEventItem } from "./top-monitor-types";

/** Events from the start of today through the selected number of calendar days. */
export function getAgendaEvents(
  events: CalendarEventItem[],
  days: CalendarAgendaDays,
  now: Date = new Date(),
): CalendarEventItem[] {
  const windowStart = new Date(now);
  windowStart.setHours(0, 0, 0, 0);
  const windowEnd = new Date(windowStart);
  windowEnd.setDate(windowEnd.getDate() + days);

  return events
    .filter((event) => {
      const start = new Date(event.start).getTime();
      return Number.isFinite(start) && start >= windowStart.getTime() && start < windowEnd.getTime();
    })
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, 5);
}
