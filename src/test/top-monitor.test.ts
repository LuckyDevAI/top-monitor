import { describe, expect, it } from "vitest";
import {
  formatNetworkSpeed,
  getDiskUsageSeverity,
  parseIcsEvents,
} from "@/lib/formatters";

describe("TOP MONITOR core rules", () => {
  it("classifies disk usage thresholds (<85 normal, >=85 warning/orange, >=95 critical/red)", () => {
    expect(getDiskUsageSeverity(42)).toBe("normal");
    expect(getDiskUsageSeverity(84.9)).toBe("normal");
    expect(getDiskUsageSeverity(85)).toBe("warning");
    expect(getDiskUsageSeverity(94.9)).toBe("warning");
    expect(getDiskUsageSeverity(95)).toBe("critical");
    expect(getDiskUsageSeverity(99)).toBe("critical");
  });

  it("formats network speeds cleanly in KB/s and MB/s", () => {
    expect(formatNetworkSpeed(0)).toBe("0 KB/s");
    expect(formatNetworkSpeed(512)).toBe("512 KB/s");
    expect(formatNetworkSpeed(1024)).toBe("1.00 MB/s");
    expect(formatNetworkSpeed(2560)).toBe("2.50 MB/s");
  });

  it("parses ICS files including recurring RRULE events", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "UID:daily-standup",
      "SUMMARY:Standup Team",
      "LOCATION:Teams",
      "DTSTART:20261128T090000Z",
      "DTEND:20261128T093000Z",
      "RRULE:FREQ=DAILY;COUNT=3",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const events = parseIcsEvents(ics, new Date("2026-11-28T08:00:00Z"), 5);
    expect(events).toHaveLength(3);
    expect(events[0]?.title).toBe("Standup Team");
    expect(events[0]?.location).toBe("Teams");
    expect(events[0]?.recurring).toBe(true);
    expect(events[2]?.start).toBe("2026-11-30T09:00:00.000Z");
  });
});