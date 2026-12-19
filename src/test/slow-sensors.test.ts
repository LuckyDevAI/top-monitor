import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
const require = createRequire(import.meta.url);
type CacheFactory = (read: () => Promise<number>, interval: number, now: () => number) => { get: () => Promise<number> };
for (const wrapper of ["electron", "desktop"]) {
 const { createSlowSensorCache } = require(`../../${wrapper}/slow-sensors.cjs`) as { createSlowSensorCache: CacheFactory };
 describe(`${wrapper} slow sensor cache`, () => {
  it("keeps CPU ticks unblocked while the one-second network scan is pending", async () => {
   let now = 0; let reads = 0;
   let finish: ((value: number) => void) | undefined;
   const cache = createSlowSensorCache(() => {
    reads++; return reads === 1 ? Promise.resolve(10) : new Promise(resolve => { finish = resolve; });
   }, 1000, () => now);
   expect(await cache.get()).toBe(10); now = 1000;
   expect(await cache.get()).toBe(10); now = 2000;
   expect(await cache.get()).toBe(10); expect(reads).toBe(2);
   finish?.(20); await Promise.resolve(); await Promise.resolve();
   expect(await cache.get()).toBe(20);
  });
  it("keeps slow readings for five seconds while fast samples continue", async () => {
   let now = 0; let reads = 0;
   const cache = createSlowSensorCache(async () => ++reads, 5000, () => now);
   expect(await cache.get()).toBe(1);
   for (now = 1000; now < 5000; now += 1000) expect(await cache.get()).toBe(1);
   expect(reads).toBe(1);
   await cache.get(); await Promise.resolve(); await Promise.resolve();
   expect(reads).toBe(2);
  });
  it("does not overlap pending scans and retains cached data on failure", async () => {
   let now = 0; let reads = 0; let rejectScan: (() => void) | undefined;
   const cache = createSlowSensorCache(() => {
    reads++; return reads === 1 ? Promise.resolve(42) : new Promise((_resolve, reject) => { rejectScan = () => reject(new Error("Unavailable")); });
   }, 5000, () => now);
   expect(await cache.get()).toBe(42); now = 5000;
   expect(await cache.get()).toBe(42); expect(await cache.get()).toBe(42); expect(reads).toBe(2);
   rejectScan?.(); await Promise.resolve(); await Promise.resolve();
   now = 5001; expect(await cache.get()).toBe(42); expect(reads).toBe(2);
  });
 });
}