// Native telemetry can be exercised without launching Electron or PowerShell.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

for (const file of ["desktop/main.js", "electron/main.cjs"]) {
  describe(`active Windows telemetry: ${file}`, () => {
    it("uses the same adapter for identity and counters and resets on adapter changes", async () => {
      const source = readFileSync(file, "utf8");
      const start = source.indexOf("let previousWindowsNetwork = null;");
      const end = source.indexOf("\nasync function queryStaticHardware", start) > 0
        ? source.indexOf("\nasync function queryStaticHardware", start)
        : source.indexOf("\nfunction sampleLinuxNetKb", start);
      expect(start).toBeGreaterThan(0);
      expect(end).toBeGreaterThan(start);
      let now = 1000;
      let adapter = { id: 2, name: "Ethernet", description: "Realtek PCIe 5GbE Family Controller", rx: 0, tx: 0 };
      const query = runInNewContext(`${source.slice(start, end)}; queryWindowsNetwork`, {
        Date: { now: () => now },
        execFile: (_bin: string, _args: string[], _options: unknown, callback: (error: null, stdout: string) => void) => callback(null, JSON.stringify(adapter)),
      }) as () => Promise<{ interfaceName: string; downloadKbPerSec: number; uploadKbPerSec: number }>;
      expect((await query()).interfaceName).toBe("Ethernet · Realtek PCIe 5GbE Family Controller");
      now = 2000;
      adapter = { ...adapter, rx: 10240, tx: 5120 };
      expect(await query()).toMatchObject({ downloadKbPerSec: 10, uploadKbPerSec: 5 });
      now = 3000;
      adapter = { ...adapter, id: 3, name: "Wi-Fi", description: "Wireless", rx: 999999 };
      expect(await query()).toMatchObject({ interfaceName: "Wi-Fi · Wireless", downloadKbPerSec: 0, uploadKbPerSec: 0 });
      now = 4000;
      adapter = { ...adapter, rx: 0, tx: 0 };
      expect(await query()).toMatchObject({ downloadKbPerSec: 0, uploadKbPerSec: 0 });
    });
  });
}