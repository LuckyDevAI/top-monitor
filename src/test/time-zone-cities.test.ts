import { describe, expect, it } from "vitest";
import { PRESET_ZONES, selectClockCity, rememberCity } from "@/lib/time-zone-cities";
import type { TimeZoneEntry } from "@/lib/top-monitor-types";

describe("recent time-zone cities", () => {
  it("allows four additional clocks and only replaces the oldest when adding a fifth", () => {
    let selected: TimeZoneEntry[] = [];
    for (const city of PRESET_ZONES.slice(0, 4)) selected = selectClockCity(selected, city);
    expect(selected).toEqual(PRESET_ZONES.slice(0, 4));
    const fifth = PRESET_ZONES[4]!;
    expect(selectClockCity(selected, fifth)).toEqual(PRESET_ZONES.slice(1, 5));
  });
  it("does not duplicate or displace an already selected clock", () => {
    const selected = PRESET_ZONES.slice(0, 4);
    expect(selectClockCity(selected, selected[0]!)).toEqual(selected);
  });
  it("keeps exactly the last 8 selected cities, newest first", () => {
    let recent: TimeZoneEntry[] = [];
    for (let i = 0; i < 12; i += 1) recent = rememberCity(recent, { id: `city-${i}`, label: `City ${i}`, timeZone: "Europe/Rome" });
    expect(recent).toHaveLength(8);
    expect(recent.map((city) => city.id)).toEqual(["city-11", "city-10", "city-9", "city-8", "city-7", "city-6", "city-5", "city-4"]);
  });
  it("promotes a repeated city without duplicates and retains different cities sharing a zone", () => {
    const rome = { id: "rome", label: "Roma", timeZone: "Europe/Rome" };
    const milan = { id: "milan", label: "Milano", timeZone: "Europe/Rome" };
    const recent = rememberCity(rememberCity(rememberCity([], rome), milan), rome);
    expect(recent.map((city) => city.id)).toEqual(["rome", "milan"]);
    expect(JSON.parse(JSON.stringify(recent))).toEqual(recent);
  });
});