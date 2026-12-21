import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import { PRIVACY_CHECK_IDS, privacySummary, unavailablePrivacyReport, type PrivacyReport } from "@/lib/hardware-privacy";
import { getModuleDimensions } from "@/lib/window-geometry";
const require = createRequire(import.meta.url);
const native = require("../../electron/hardware-privacy.cjs");
function allOk(): PrivacyReport { return { source: "desktop", scannedAt: 1000, checks: PRIVACY_CHECK_IDS.map((id) => ({ id, level: "ok" })) }; }
describe("privacy traffic light", () => {
  it("green means all checks OK", () => { expect(privacySummary(allOk())).toBe("ok"); });
  it("yellow means attention or unverified data", () => {
    const report = allOk(); report.checks[0]!.level = "warn";
    expect(privacySummary(report)).toBe("warn");
    expect(privacySummary(unavailablePrivacyReport("desktop"))).toBe("warn");
    expect(privacySummary({ ...allOk(), checks: [] })).toBe("warn");
    expect(privacySummary(null)).toBe("warn");
  });
  it("red takes priority over attention and missing data", () => {
    const report = unavailablePrivacyReport("desktop"); report.checks[0]!.level = "crit";
    expect(privacySummary(report)).toBe("crit");
  });
  it("browser never reassures with simulated green", () => { expect(privacySummary({ ...allOk(), source: "browser" })).toBe("warn"); });
  it("keeps privacy one square", () => { expect(getModuleDimensions("privacy")).toEqual({ width: 100, height: 100 }); });
});
describe("native privacy checks", () => {
  it("maps disabled firewall to immediate check, permissions to attention and missing fields to unknown", () => {
    const checks = native.windowsChecks({ devices: 3, firewall: false, camera: true, microphone: false, protection: false });
    expect(checks.find((c: { id: string }) => c.id === "firewall").level).toBe("crit");
    expect(checks.find((c: { id: string }) => c.id === "camera").level).toBe("warn");
    expect(checks.find((c: { id: string }) => c.id === "microphone").level).toBe("ok");
    expect(checks.find((c: { id: string }) => c.id === "encryption").level).toBe("unknown");
    expect(JSON.stringify(checks)).not.toContain("serial");
  });
  it("macOS disabled/enabled text is parsed without confusing the two", () => {
    expect(native.binaryState("Firewall is disabled. (State = 0)", /enabled|State = 1/i, /disabled|State = 0/i, true)).toBe("crit");
    expect(native.binaryState(null, /enabled/, /disabled/)).toBe("unknown");
  });
  for (const file of ["electron", "desktop"]) {
    it(`${file} rejects other windows/subframes and merges overlapping scans`, async () => {
      const helper = require(`../../${file}/hardware-privacy.cjs`);
      const mainFrame = { url: "http://127.0.0.1:8080/" }; const webContents = { mainFrame };
      const win = { webContents, isDestroyed: () => false };
      const scan = vi.fn(async () => allOk());
      const handler = helper.createPrivacyScanHandler(() => win, (url: string) => url === "http://127.0.0.1:8080/", scan);
      expect(() => handler({ sender: {}, senderFrame: mainFrame })).toThrow("Untrusted");
      expect(() => handler({ sender: webContents, senderFrame: {} })).toThrow("Untrusted");
      mainFrame.url = "https://external.example/";
      expect(() => handler({ sender: webContents, senderFrame: mainFrame })).toThrow("Untrusted");
      mainFrame.url = "http://127.0.0.1:8080/";
      expect(scan).not.toHaveBeenCalled();
      const event = { sender: webContents, senderFrame: mainFrame };
      const a = handler(event); const b = handler(event);
      expect(a).toBe(b); await a;
      expect(scan).toHaveBeenCalledTimes(1);
      await handler(event); expect(scan).toHaveBeenCalledTimes(2);
    });
  }
});