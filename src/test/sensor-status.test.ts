import { describe, expect, it } from "vitest";
import { diskStatus, ioStatus, tempStatus } from "@/lib/sensor-status";

const disk = (usedPercent: number) => ({ letter: "C:", label: "", usedGb: 0, totalGb: 0, freeGb: 0, usedPercent, removable: false });

describe("sensor status thresholds", () => {
  it("disks: green <80, yellow 80-90, red >90", () => {
    expect(diskStatus({ disks: [disk(79)], smart: [] })).toBe("ok");
    expect(diskStatus({ disks: [disk(80)], smart: [] })).toBe("warn");
    expect(diskStatus({ disks: [disk(90)], smart: [] })).toBe("warn");
    expect(diskStatus({ disks: [disk(91), disk(10)], smart: [] })).toBe("crit");
  });
  it("I/O: green <300, yellow 300-900, red >900 MB/s", () => {
    expect(ioStatus(299)).toBe("ok");
    expect(ioStatus(300)).toBe("warn");
    expect(ioStatus(900)).toBe("warn");
    expect(ioStatus(901)).toBe("crit");
  });
  it("temperature: green <75, yellow 75-88, red >88 °C", () => {
    expect(tempStatus([60, null])).toBe("ok");
    expect(tempStatus([60, 75])).toBe("warn");
    expect(tempStatus([89])).toBe("crit");
    expect(tempStatus([null])).toBe("ok");
  });
});
