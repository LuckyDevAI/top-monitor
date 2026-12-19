/** ISO week: Monday first, week 1 contains the year's first Thursday. */
export function isoWeek(date: Date): number {
 const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
 day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
 const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
 return Math.ceil(((day.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function monthDays(month: Date): Date[] {
 const start = new Date(month.getFullYear(), month.getMonth(), 1, 12);
 start.setDate(start.getDate() - (start.getDay() + 6) % 7);
 return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index, 12));
}