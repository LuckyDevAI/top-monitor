import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { HistoryLineBackdrop } from "@/components/widget/DigitalSensors";
import { CpuTile, GpuTile, RamTile } from "@/components/widget/ComputeTiles";

afterEach(cleanup);

it.each([
  ["CPU", 75, [74, 75, 89, 90]],
  ["GPU", 80, [79, 80, 89, 90]],
  ["RAM", 80, [79, 80, 89, 90]],
] as const)("keeps each %s history sample green, orange or red at its own load", (_name, warningPercent, samples) => {
  const { container } = render(<HistoryLineBackdrop history={[...samples]} percent={0} warningPercent={warningPercent} />);
  const bars = [...container.querySelectorAll("[data-history-line]")];
  expect(bars.map((bar) => bar.getAttribute("data-history-line"))).toEqual(["ok", "warn", "warn", "crit"]);
  expect(bars.map((bar) => Number(bar.getAttribute("d")?.split(" ").at(-1)))).toEqual(samples.map((value) => 100 - value));
  expect(bars.map((bar) => bar.getAttribute("stroke"))).toEqual(["var(--compute-bar-ok)", "var(--compute-bar-warn)", "var(--compute-bar-warn)", "var(--compute-bar-crit)"]);
  const fills = [...container.querySelectorAll("[data-history-fill]")];
  expect(fills.map((fill) => fill.getAttribute("data-history-fill"))).toEqual(["ok", "warn", "warn", "crit"]);
  expect(fills.map((fill) => fill.getAttribute("fill"))).toEqual(["var(--compute-bar-ok)", "var(--compute-bar-warn)", "var(--compute-bar-warn)", "var(--compute-bar-crit)"]);
  expect(container.querySelector("[data-history-grid]")?.getAttribute("stroke")).toBe("var(--network-grid)");
});

it("keeps the latest 24 samples without repeating the current reading", () => {
  const { container } = render(<HistoryLineBackdrop history={Array.from({ length: 30 }, (_, i) => i)} percent={99} warningPercent={80} />);
  const bars = [...container.querySelectorAll("[data-history-line]")];
  expect(bars).toHaveLength(24);
  expect(bars[0]?.getAttribute("d")).toMatch(/ 94$/);
  expect(bars[23]?.getAttribute("d")).toMatch(/ 71$/);
});

const cpu = { name: "CPU test", loadPercent: 36, clockGhz: 3.5, cores: 8, threads: 16 };
const gpu = { name: "GPU test", loadPercent: 79, clockGhz: 2.475, vramUsedGb: 8, vramTotalGb: 12, tempC: 68 };
const ram = { usedGb: 13.4, totalGb: 32, usedPercent: 42 };

it("keeps CPU, GPU and RAM sensor readings in their own modules", () => {
  const props = { lang: "it" as const, isElectron: true, onCollapse: () => {} };
  render(<><CpuTile {...props} cpu={cpu} /><GpuTile {...props} gpu={gpu} /><RamTile {...props} ram={ram} /></>);
  const cpuTile = within(screen.getByRole("region", { name: "CPU" }));
  const gpuTile = within(screen.getByRole("region", { name: "GPU" }));
  const ramTile = within(screen.getByRole("region", { name: "RAM" }));
  expect(cpuTile.getByText("36%")).toBeInTheDocument();
  expect(cpuTile.getByText("CPU / 3.5 GHz")).toBeInTheDocument();
  expect(cpuTile.queryByText("79%")).not.toBeInTheDocument();
  expect(gpuTile.getByText("79%")).toBeInTheDocument();
  expect(gpuTile.getByText("GPU / 2.475 GHz")).toBeInTheDocument();
  expect(gpuTile.queryByText("42%")).not.toBeInTheDocument();
  expect(ramTile.getByText("42%")).toBeInTheDocument();
  expect(ramTile.getByText("13.4 / 32 GB")).toBeInTheDocument();
});

it("does not expose fake real clocks in the browser modules", () => {
  const props = { lang: "it" as const, isElectron: false, onCollapse: () => {} };
  render(<><CpuTile {...props} cpu={cpu} /><GpuTile {...props} gpu={gpu} /></>);
  expect(screen.getByText("CPU / — GHz")).toBeInTheDocument();
  expect(screen.getByText("GPU / — GHz")).toBeInTheDocument();
});

it("marks inaccessible native VRAM as unknown rather than a measured zero capacity", () => {
  render(<GpuTile lang="it" isElectron onCollapse={() => {}} gpu={{ ...gpu, vramTotalGb: 0, vramUsedGb: 0 }} />);
  expect(screen.getByText("VRAM — GB")).toBeInTheDocument();
  expect(screen.queryByText("VRAM 0.0/0.0 GB")).not.toBeInTheDocument();
});