import { describe, expect, it } from "vitest";
import {
  formatNetworkSpeed,
  formatStorageMax,
  formatStorageSize,
  getDiskUsageSeverity,
  getTempSeverity,
  pairDisksWithSmart,
  parseIcsEvents,
} from "@/lib/formatters";
import { MODULE_ORDER } from "@/lib/i18n";
import { getAgendaEvents } from "@/lib/calendar-agenda";
import { createDefaultSettings, normalizeSimulatedHardware } from "@/lib/xc-bridge";
import { cleanWebGlRenderer } from "@/lib/hardware-detect";
import { MAX_INTERFACE_LABEL, shortenInterfaceLabel } from "@/lib/network-label";
import { SUPPORT_FAQS, supportTicketSchema } from "@/lib/support-knowledge";
import {
  applyWindowResize,
  getHorizontalLayout,
  getHorizontalPresetWidth,
  getModuleColSpan,
  getModuleDimensions,
  getModuleScale,
  getTileSize,
  getVerticalColumns,
  getVerticalLayout,
  getWindowWidthForColumns,
  clampWindowWidthToViewport,
  MODULE_TILE_SIZE,
  SQUARE_BASE_SIZE,
  WIDGET_CHROME_WIDTH,
  WIDGET_DEFAULT_WIDTH,
  WIDGET_MIN_WIDTH,
} from "@/lib/window-geometry";
import { getAnalogClockAngles } from "@/components/widget/AnalogClockTile";

describe("TOP MONITOR core rules", () => {
  const agendaNow = new Date(2026, 11, 7, 12, 0, 0);
  const agendaFixtures = [
    { id: "yesterday", title: "Ieri", start: new Date(2026, 11, 6, 15).toISOString() },
    { id: "today", title: "Oggi", start: new Date(2026, 11, 7, 15).toISOString() },
    { id: "day-2", title: "Giorno 2", start: new Date(2026, 11, 8, 9).toISOString() },
    { id: "day-3", title: "Giorno 3", start: new Date(2026, 11, 9, 9).toISOString() },
    { id: "day-4", title: "Giorno 4", start: new Date(2026, 11, 10, 9).toISOString() },
    { id: "day-7", title: "Giorno 7", start: new Date(2026, 11, 13, 9).toISOString() },
    { id: "day-8", title: "Giorno 8", start: new Date(2026, 11, 14, 9).toISOString() },
  ];

  it("classifies disk usage thresholds (<85 normal, >=85 warning/orange, >=95 critical/red)", () => {
    expect(getDiskUsageSeverity(42)).toBe("normal");
    expect(getDiskUsageSeverity(84.9)).toBe("normal");
    expect(getDiskUsageSeverity(85)).toBe("warning");
    expect(getDiskUsageSeverity(94.9)).toBe("warning");
    expect(getDiskUsageSeverity(95)).toBe("critical");
    expect(getDiskUsageSeverity(99)).toBe("critical");
  });

  it("classifies temperature OK / warning / critical thresholds for CPU, GPU and SMART disks", () => {
    expect(getTempSeverity(48, "disk")).toBe("normal");
    expect(getTempSeverity(50, "disk")).toBe("warning");
    expect(getTempSeverity(60, "disk")).toBe("critical");
    expect(getTempSeverity(68, "cpu")).toBe("normal");
    expect(getTempSeverity(75, "gpu")).toBe("warning");
    expect(getTempSeverity(85, "cpu")).toBe("critical");
  });

  it("formats network speeds cleanly in KB/s and MB/s", () => {
    expect(formatNetworkSpeed(0)).toBe("0 KB/s");
    expect(formatNetworkSpeed(512)).toBe("512 KB/s");
    expect(formatNetworkSpeed(1024)).toBe("1.00 MB/s");
    expect(formatNetworkSpeed(2560)).toBe("2.50 MB/s");
  });

  it("keeps the visible LAN adapter name within 20 characters", () => {
    const real = "Ethernet · Realtek PCIe 5GbE Family Controller";
    expect(shortenInterfaceLabel(real)).toBe("Ethernet · PCIe 5GbE");
    expect(shortenInterfaceLabel(real).length).toBeLessThanOrEqual(MAX_INTERFACE_LABEL);
    expect(shortenInterfaceLabel("Ethernet")).toBe("Ethernet");
    expect(shortenInterfaceLabel("Realtek PCIe 5GbE Family Controller")).toBe("Realtek PCIe 5GbE");
    expect(shortenInterfaceLabel("Intel(R) Ethernet Controller I225-V")).toBe("Ethernet I225-V");
    expect(shortenInterfaceLabel("ASUSTechNF3M410G18J10028010309").length).toBeLessThanOrEqual(
      MAX_INTERFACE_LABEL,
    );
  });

  it("formats disk free space cleanly in GB and TB (like Questo PC)", () => {
    expect(formatStorageSize(156)).toBe("156G");
    expect(formatStorageSize(452)).toBe("452G");
    expect(formatStorageSize(1147)).toBe("1.12T");
  });

  it("formats maximum sensor disk capacities cleanly (e.g. 2 TB, 1 TB, 500 GB)", () => {
    expect(formatStorageMax(1905)).toBe("2 TB");
    expect(formatStorageMax(1853)).toBe("2 TB");
    expect(formatStorageMax(931)).toBe("1 TB");
    expect(formatStorageMax(464)).toBe("500 GB");
    expect(formatStorageMax(238)).toBe("256 GB");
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

  it("shows only today's events in the 1-day agenda", () => {
    expect(getAgendaEvents(agendaFixtures, 1, agendaNow).map((event) => event.id)).toEqual(["today"]);
  });

  it("includes today and the next two calendar days in the 3-day agenda", () => {
    expect(getAgendaEvents(agendaFixtures, 3, agendaNow).map((event) => event.id)).toEqual([
      "today",
      "day-2",
      "day-3",
    ]);
  });

  it("includes today and the next six calendar days in the 7-day agenda", () => {
    expect(getAgendaEvents(agendaFixtures, 7, agendaNow).map((event) => event.id)).toEqual([
      "today",
      "day-2",
      "day-3",
      "day-4",
      "day-7",
    ]);
  });

  it("limits every agenda range to the first five events in chronological order", () => {
    const sixEvents = Array.from({ length: 6 }, (_, index) => ({
      id: `event-${index + 1}`,
      title: `Evento ${index + 1}`,
      start: new Date(2026, 11, 7 + index, 9).toISOString(),
    }));
    expect(getAgendaEvents(sixEvents, 7, agendaNow).map((event) => event.id)).toEqual([
      "event-1",
      "event-2",
      "event-3",
      "event-4",
      "event-5",
    ]);
  });

  it("resizes TOP MONITOR from right, left, top, bottom and corners while anchoring the opposite edge", () => {
    const orig = { x: 200, y: 100, width: 620, height: 420 };
    const limits = { minWidth: 260, maxWidth: 1200, minHeight: 170, maxHeight: 900, minX: 8, minY: 8 };

    // Right edge (DX): grows width, keeps x anchored
    expect(applyWindowResize(orig, "e", 80, 0, limits)).toEqual({ x: 200, y: 100, width: 700, height: 420 });

    // Left edge (SX): dragging left (-60) grows width and shifts x left, keeping right edge = 820
    const fromLeft = applyWindowResize(orig, "w", -60, 0, limits);
    expect(fromLeft).toEqual({ x: 140, y: 100, width: 680, height: 420 });
    expect(fromLeft.x + fromLeft.width).toBe(orig.x + orig.width);

    // Bottom edge (BASSO): grows height, keeps y anchored
    expect(applyWindowResize(orig, "s", 0, 100, limits)).toEqual({ x: 200, y: 100, width: 620, height: 520 });

    // Top edge (ALTO): dragging up (-50) grows height and shifts y up, keeping bottom edge = 520
    const fromTop = applyWindowResize(orig, "n", 0, -50, limits);
    expect(fromTop).toEqual({ x: 200, y: 50, width: 620, height: 470 });
    expect(fromTop.y + fromTop.height).toBe(orig.y + orig.height);

    // Top-left corner (NW): clamps cleanly at minWidth / minHeight without drifting past opposite edge
    const clamped = applyWindowResize(orig, "nw", 500, 400, limits);
    expect(clamped).toEqual({ x: 560, y: 350, width: 260, height: 170 });
  });

  it("assigns 1-square, 2-square and 4-square module sizes and adapts columns to widget width", () => {
    expect(MODULE_TILE_SIZE.cpu).toBe(1);
    expect(MODULE_TILE_SIZE.ram).toBe(1);
    // Rete: un singolo quadrato.
    expect(MODULE_TILE_SIZE.network).toBe(1);
    expect(MODULE_TILE_SIZE.analogClock).toBe(1);
    expect(MODULE_TILE_SIZE.gpu).toBe(1);
    expect(MODULE_TILE_SIZE.disks).toBe(4);
    expect(MODULE_TILE_SIZE.streamDeck).toBe(2);
    expect(getModuleColSpan("disks", 4)).toBe(2);
    expect(getModuleColSpan("disks", 1)).toBe(1);
    // Orologio Rotondo rimane un solo modulo quadrato.
    expect(getModuleColSpan("analogClock", 4)).toBe(1);
    expect(getModuleColSpan("analogClock", 6)).toBe(1);
    expect(getModuleColSpan("analogClock", 1)).toBe(1);
    // Verticale: 3 colonne sempre, anche con la finestra molto larga.
    expect(getVerticalColumns(120)).toBe(1);
    expect(getVerticalColumns(180)).toBe(2);
    expect(getVerticalColumns(312)).toBe(3);
    expect(getVerticalColumns(1385)).toBe(3);

    // Quadrati 100x100 px esatti alla misura iniziale della finestra.
    expect(SQUARE_BASE_SIZE).toBe(100);
    expect(WIDGET_DEFAULT_WIDTH - WIDGET_CHROME_WIDTH).toBe(312);
    expect(getTileSize(312, 3)).toBe(100);
  });

  it("keeps 100 px squares in a narrow viewport instead of stretching the window", () => {
    // Anteprima stretta (521 px): la finestra tiene la sua misura, non si allarga.
    expect(clampWindowWidthToViewport(WIDGET_DEFAULT_WIDTH, 521)).toBe(327);
    expect(
      getTileSize(clampWindowWidthToViewport(WIDGET_DEFAULT_WIDTH, 521) - WIDGET_CHROME_WIDTH, 3),
    ).toBe(100);
    // Una finestra più larga dello schermo entra comunque, senza uscire dai bordi.
    expect(clampWindowWidthToViewport(1200, 521)).toBe(505);
    expect(clampWindowWidthToViewport(1200, 320)).toBe(304);
    // Su schermi minuscoli resta almeno la misura minima della finestra.
    expect(clampWindowWidthToViewport(1200, 200)).toBe(WIDGET_MIN_WIDTH);
  });

  it("uses exact requested module dimensions without including inter-module gaps", () => {
    for (const id of MODULE_ORDER.filter((id) => id !== "disks" && id !== "streamDeck" && id !== "calendar" && id !== "network")) {
      expect(getModuleDimensions(id)).toEqual({ width: 100, height: 100 });
    }
    expect(getModuleColSpan("calendar", 3)).toBe(1);
    expect(getModuleDimensions("calendar")).toEqual({ width: 100, height: 200 });
    // Rete: 1×1.
    expect(getModuleColSpan("network", 3)).toBe(1);
    expect(getModuleDimensions("network")).toEqual({ width: 100, height: 100 });
    expect(getModuleDimensions("streamDeck")).toEqual({ width: 200, height: 100 });
    expect(getModuleDimensions("disks")).toEqual({ width: 200, height: 200 });
  });

  it("grows every module and its text in proportion when the window is dragged wider", () => {
    // Misura iniziale: 3 colonne da 100 px che riempiono la finestra senza spazio vuoto.
    expect(getTileSize(WIDGET_DEFAULT_WIDTH - WIDGET_CHROME_WIDTH, 3)).toBe(100);
    expect(getModuleScale(getTileSize(312, 3))).toBe(1);

    // Finestra più larga: moduli e testi crescono insieme, restando 3 colonne.
    expect(getVerticalColumns(490)).toBe(3);
    expect(getTileSize(490, 3)).toBe(159);
    expect(getModuleScale(159)).toBeCloseTo(1.59, 2);
    expect(getModuleDimensions("cpu", 159)).toEqual({ width: 159, height: 159 });
    expect(getModuleDimensions("calendar", 159)).toEqual({ width: 159, height: 318 });
    expect(getModuleDimensions("streamDeck", 159)).toEqual({ width: 318, height: 159 });
    expect(getModuleDimensions("disks", 159)).toEqual({ width: 318, height: 318 });

    // Orizzontale: 2 righe; il nuovo quadrato privacy aggiunge una colonna a moduli tutti aperti.
    const columns = getHorizontalLayout(MODULE_ORDER).columns;
    expect(columns).toBe(11);
    expect(getTileSize(1085, columns)).toBe(93);

    // Finestra più stretta: si riduce tutto, senza scendere sotto il minimo.
    expect(getTileSize(200, 3)).toBe(62);
    expect(getTileSize(60, 3)).toBe(60);
  });

  it("sizes the window exactly for the two fixed vertical column counts", () => {
    expect(getWindowWidthForColumns(2)).toBe(221);
    expect(getWindowWidthForColumns(3)).toBe(327);
    expect(getWindowWidthForColumns(3)).toBe(WIDGET_DEFAULT_WIDTH);
    expect(getWindowWidthForColumns(2)).toBe(WIDGET_MIN_WIDTH);
    // Ogni colonna fissa tiene i quadrati da 100 px alla sua larghezza dedicata.
    expect(getTileSize(getWindowWidthForColumns(2) - WIDGET_CHROME_WIDTH, 2)).toBe(100);
    expect(getTileSize(getWindowWidthForColumns(3) - WIDGET_CHROME_WIDTH, 3)).toBe(100);
  });

  it("keeps the two-column fixed layout at two columns even in a very wide window", () => {
    expect(getVerticalColumns(312, 2)).toBe(2);
    expect(getVerticalColumns(1385, 2)).toBe(2);
    expect(getVerticalColumns(120, 2)).toBe(1);
    expect(getVerticalColumns(312, 3)).toBe(3);
    expect(getVerticalColumns(312)).toBe(3);
  });

  it("spreads the horizontal grid over three rows and narrows the window accordingly", () => {
    const two = getHorizontalLayout(MODULE_ORDER, 2);
    const three = getHorizontalLayout(MODULE_ORDER, 3);
    expect(two.rows).toBe(2);
    expect(three.rows).toBe(3);
    expect(three.columns).toBeLessThan(two.columns);
    expect(getHorizontalPresetWidth(MODULE_ORDER, 2)).toBe(getWindowWidthForColumns(two.columns));
    expect(getHorizontalPresetWidth(MODULE_ORDER, 3)).toBe(getWindowWidthForColumns(three.columns));
    const occupied = new Set<string>();
    for (const placement of three.placements.values()) {
      expect(placement.row + placement.rowSpan - 1).toBeLessThanOrEqual(3);
      for (let r = 0; r < placement.rowSpan; r += 1) {
        for (let c = 0; c < placement.span; c += 1) {
          const key = `${placement.row + r}:${placement.col + c}`;
          expect(occupied.has(key)).toBe(false);
          occupied.add(key);
        }
      }
    }
    expect(occupied.size).toBe(21);
  });

  it("calculates exact analog clock hand angles for the square round-clock tile", () => {
    const atThreeThirty = new Date(2026, 10, 28, 3, 30, 15);
    const angles = getAnalogClockAngles(atThreeThirty);
    expect(angles.hourDeg).toBe(105);
    expect(angles.minuteDeg).toBe(181.5);
    expect(angles.secondDeg).toBe(90);
  });

  it("keeps Disks+SMART together and CPU, GPU and RAM independent", () => {
    expect(MODULE_ORDER).toContain("disks");
    expect(MODULE_ORDER as string[]).not.toContain("smart");
    expect(MODULE_ORDER).toContain("cpu");
    expect(MODULE_ORDER).toContain("gpu");
    expect(MODULE_ORDER).toContain("ram");
    expect(MODULE_ORDER).toContain("analogClock");
    expect(MODULE_ORDER).toHaveLength(16);
  });

  it("pairs SMART drive type and temperature inline with each fixed disk and skips removable USB drives", () => {
    const paired = pairDisksWithSmart(
      [
        { letter: "C:", label: "Windows", usedGb: 400, totalGb: 1000, freeGb: 600, usedPercent: 40, removable: false, smartDriveId: "nvme0" },
        { letter: "F:", label: "USB", usedGb: 50, totalGb: 100, freeGb: 50, usedPercent: 50, removable: true },
        { letter: "D:", label: "Data", usedGb: 200, totalGb: 1000, freeGb: 800, usedPercent: 20, removable: false },
      ],
      [
        { id: "nvme0", name: "Samsung 990 PRO 2TB", bus: "NVMe", tempC: 48, health: "OK" },
        { id: "sata0", name: "Crucial MX500 2TB", bus: "SATA", tempC: 34, health: "OK" },
      ],
    );
    expect(paired[0]?.smart?.name).toBe("Samsung 990 PRO 2TB");
    expect(paired[0]?.smart?.tempC).toBe(48);
    expect(paired[1]?.smart).toBeNull();
    expect(paired[2]?.smart?.name).toBe("Crucial MX500 2TB");
    expect(paired[2]?.smart?.tempC).toBe(34);
  });

  it("provides a default direct calendar link in widget settings", () => {
    const defaults = createDefaultSettings();
    expect(defaults.calendarLinkUrl).toBe("https://calendar.google.com");
    expect(defaults.calendarAgendaDays).toBe(1);
  });

  it("includes the Esegui (win+r) shortcut by default in Stream Deck controls", () => {
    const defaults = createDefaultSettings();
    const runBtn = defaults.streamDeckButtons.find((b) => b.target === "win+r");
    expect(runBtn?.label).toBe("Esegui");
    expect(runBtn?.kind).toBe("app");
  });

  it("sanitizes customized simulated PC hardware profile bounds safely", () => {
    const hw = normalizeSimulatedHardware({
      cpuName: "Intel Core i9-14900K",
      cpuCores: 24,
      cpuThreads: 16,
      gpuName: "NVIDIA RTX 4090",
      gpuVramTotalGb: 24,
      ramTotalGb: 64,
      networkInterfaceName: "Ethernet · Realtek PCIe 5GbE Family Controller",
    });
    expect(hw.cpuName).toBe("Intel Core i9-14900K");
    expect(hw.cpuThreads).toBe(24);
    expect(hw.gpuVramTotalGb).toBe(24);
    expect(hw.ramTotalGb).toBe(64);

    const fallback = normalizeSimulatedHardware({ cpuName: "  ", cpuCores: -4, ramTotalGb: 0 });
    expect(fallback.cpuName.length).toBeGreaterThan(0);
    expect(fallback.cpuCores).toBeGreaterThanOrEqual(1);
    expect(fallback.ramTotalGb).toBeGreaterThanOrEqual(2);
  });

  it("validates protected support tickets and states the no-refund account deletion rule in IT and EN FAQs", () => {
    expect(
      supportTicketSchema.safeParse({
        senderName: "Luca",
        category: "desktop",
        subject: "Richiesta sensori",
        message: "Vorrei verificare le letture della GPU su Windows.",
        platform: "windows",
      }).success,
    ).toBe(true);
    expect(
      supportTicketSchema.safeParse({
        senderName: "",
        category: "general",
        subject: "ab",
        message: "corto",
        platform: "web",
      }).success,
    ).toBe(false);
    expect(SUPPORT_FAQS.it.some((f) => f.answer.includes("NON dà diritto ad alcun rimborso"))).toBe(true);
    expect(SUPPORT_FAQS.en.some((f) => f.answer.includes("does NOT entitle you to any full or partial refund"))).toBe(true);
  });

  it("cleans WebGL ANGLE GPU strings and ignores software renderers during first-run detection", () => {
    expect(
      cleanWebGlRenderer(
        "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 SUPER (0x00002783) Direct3D11 vs_5_0 ps_5_0, D3D11)",
      ),
    ).toBe("NVIDIA GeForce RTX 4070 SUPER");
    expect(cleanWebGlRenderer("Google SwiftShader")).toBeNull();
    expect(cleanWebGlRenderer("")).toBeNull();
  });

  it("starts with the screenshot modules open in two vertical columns", () => {
    const defaults = createDefaultSettings();
    expect(Object.keys(defaults.enabledModules)).toHaveLength(16);
    expect(defaults.verticalColumns).toBe(2);
    expect(Object.entries(defaults.enabledModules).filter(([, on]) => on).map(([id]) => id).sort()).toEqual(
      ["clock", "analogClock", "weather", "cpu", "gpu", "ram", "network", "calendar", "sensorStatus", "virtualDesktops"].sort(),
    );
    for (const id of ["thermals", "disks", "diskIo", "streamDeck"] as const) {
      expect(defaults.enabledModules[id]).toBe(false);
    }
    expect(defaults.layoutOrientation).toBe("vertical");
  });

  it("packs the vertical grid in the saved order without leaving holes in the middle", () => {
    const layout = getVerticalLayout(MODULE_ORDER, 3);
    expect(layout.columns).toBe(3);
    const occupied = new Set<string>();
    for (const p of layout.placements.values()) {
      for (let r = 0; r < p.rowSpan; r += 1) {
        for (let c = 0; c < p.span; c += 1) {
          const key = `${p.row + r}:${p.col + c}`;
          expect(occupied.has(key)).toBe(false);
          occupied.add(key);
        }
      }
    }
    // 13 singoli + Agenda (2 celle) + Stream Deck (2) + Dischi & Temp (4)
    expect(occupied.size).toBe(21);
    expect(layout.placements.get("network")).toMatchObject({ span: 1, rowSpan: 1 });
    expect(layout.placements.get("calendar")).toMatchObject({ span: 1, rowSpan: 2 });
    expect(layout.placements.get("disks")).toMatchObject({ span: 2, rowSpan: 2 });
    // A wide tile can leave a single empty cell above it when its neighbour
    // blocks the other column. No whole tile may fit one row higher.
    for (const p of layout.placements.values()) {
      if (p.row === 1) continue;
      const ownCells = new Set<string>();
      for (let r = 0; r < p.rowSpan; r += 1) {
        for (let c = 0; c < p.span; c += 1) ownCells.add(`${p.row + r}:${p.col + c}`);
      }
      const blocked = Array.from({ length: p.rowSpan }, (_, r) =>
        Array.from({ length: p.span }, (_, c) => `${p.row - 1 + r}:${p.col + c}`)
      ).flat().some((key) => occupied.has(key) && !ownCells.has(key));
      expect(blocked).toBe(true);
    }
    // L'avvio predefinito a due colonne resta un rettangolo pieno.
    const defaults = createDefaultSettings();
    const defaultOrder = MODULE_ORDER.filter((id) => defaults.enabledModules[id]);
    const two = getVerticalLayout(defaultOrder, 2);
    expect(two.rows).toBeGreaterThan(1);
    const defaultCells = new Set<string>();
    for (const p of two.placements.values()) {
      for (let r = 0; r < p.rowSpan; r += 1) {
        for (let c = 0; c < p.span; c += 1) defaultCells.add(`${p.row + r}:${p.col + c}`);
      }
    }
    // Nell'avvio predefinito a due colonne solo l'ultima riga può essere corta.
    for (let row = 1; row < two.rows; row += 1) {
      for (let col = 1; col <= 2; col += 1) {
        expect(defaultCells.has(`${row}:${col}`), `cella ${row}:${col} vuota nell'avvio predefinito`).toBe(true);
      }
    }
  });

  it("keeps the reported Calendar, five-disk, Virtual Desktops and Stream Deck layout apart at every scale", () => {
    const ids = ["calendar", "disks", "virtualDesktops", "streamDeck"] as const;
    const layout = getVerticalLayout([...ids], 3);
    expect(layout.placements.get("calendar")).toMatchObject({ row: 1, col: 1, span: 1, rowSpan: 2 });
    expect(layout.placements.get("disks")).toMatchObject({ row: 1, col: 2, span: 2, rowSpan: 2 });
    expect(layout.placements.get("virtualDesktops")).toMatchObject({ row: 3, col: 1, span: 1, rowSpan: 1 });
    expect(layout.placements.get("streamDeck")).toMatchObject({ row: 3, col: 2, span: 2, rowSpan: 1 });

    for (const tileSize of [100, 159, 165, 300]) {
      const rects = ids.map((id) => {
        const placement = layout.placements.get(id)!;
        const dimensions = getModuleDimensions(id, tileSize);
        return {
          id,
          left: (placement.col - 1) * (tileSize + 6),
          top: (placement.row - 1) * (tileSize + 6),
          right: (placement.col - 1) * (tileSize + 6) + dimensions.width,
          bottom: (placement.row - 1) * (tileSize + 6) + dimensions.height,
        };
      });
      for (let first = 0; first < rects.length; first += 1) {
        for (let second = first + 1; second < rects.length; second += 1) {
          const a = rects[first]!;
          const b = rects[second]!;
          const overlapWidth = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapHeight = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          expect(overlapWidth > 0 && overlapHeight > 0, `${a.id} overlaps ${b.id} at ${tileSize}px`).toBe(false);
        }
      }
    }
  });

  it("splits the horizontal layout into the two default rows keeping the saved order", () => {
    const seven = ["clock", "analogClock", "weather", "cpu", "gpu", "ram", "network"] as import("@/lib/top-monitor-types").ModuleId[];
    const single = getHorizontalLayout(seven);
    expect(single.rows).toBe(2);
    expect(single.columns).toBe(4);
    expect(single.placements.get("clock")?.row).toBe(1);
    // I sette singoli si dividono 4 e 3.
    expect(single.placements.get("cpu")?.row).toBe(1);
    expect(single.placements.get("gpu")?.row).toBe(2);
    expect(single.placements.get("gpu")?.col).toBe(1);
    expect(single.placements.get("network")).toMatchObject({ row: 2, rowSpan: 1, span: 1 });

    const all = getHorizontalLayout(MODULE_ORDER);
    expect(all.rows).toBe(2);
    expect(all.columns).toBe(11);
    expect(all.placements.get("clock")?.row).toBe(1);
    expect(all.placements.get("disks")?.span).toBe(2);
    expect(all.placements.get("disks")?.row).toBe(1)
    expect(all.placements.get("disks")?.rowSpan).toBe(2);
    expect(all.placements.get("streamDeck")?.row).toBe(2);
    expect(new Set(all.placements.keys()).size).toBe(16);
    const occupied = new Set<string>();
    for (const placement of all.placements.values()) {
      for (let r = 0; r < placement.rowSpan; r += 1) {
        expect(placement.row + r).toBeLessThanOrEqual(2);
        for (let c = 0; c < placement.span; c += 1) {
          const key = `${placement.row + r}:${placement.col + c}`;
          expect(occupied.has(key)).toBe(false);
          occupied.add(key);
        }
      }
    }
  });
});