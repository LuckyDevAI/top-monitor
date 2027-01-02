import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NetworkTile } from "@/components/widget/NetworkTile";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const snapshot = (downloadKbPerSec: number, uploadKbPerSec: number) => ({
  interfaceName: "Ethernet",
  localIp: "",
  downloadKbPerSec,
  uploadKbPerSec,
});

it("keeps chronological download/upload lines and current measurements inside the graph", () => {
  const { container, rerender } = render(<NetworkTile lang="it" network={snapshot(300, 150)} dlHistory={[100, 200, 300]} ulHistory={[50, 100, 150]} isElectron={false} onCollapse={() => {}} />);
  const meter = screen.getByRole("meter", { name: "Traffico di rete" });
  expect(meter).toContainElement(screen.getByText("↓ 2,5 Mb"));
  expect(meter).toContainElement(screen.getByText("↑ 1,2 Mb"));
  const bars = container.querySelectorAll('[data-network-direction="download"]');
  expect(bars).toHaveLength(3);
  expect(100 - Number(bars[0]?.getAttribute("d")?.split(" ").at(-1))).toBeCloseTo(8.192);
  expect(100 - Number(bars[1]?.getAttribute("d")?.split(" ").at(-1))).toBeCloseTo(16.384);
  expect(100 - Number(bars[2]?.getAttribute("d")?.split(" ").at(-1))).toBeCloseTo(24.576);
  rerender(<NetworkTile lang="it" network={snapshot(0, 0)} dlHistory={[...Array(30).fill(100), 0]} ulHistory={[...Array(30).fill(50), 0]} isElectron={true} onCollapse={() => {}} />);
  expect(container.querySelectorAll('[data-network-direction="download"]')).toHaveLength(24);
  expect(container.querySelectorAll('[data-network-direction="download"]')[23]?.getAttribute("d")).toMatch(/ 100$/);
});

it("colors the lines with the same traffic-light palette used by CPU, GPU and RAM", () => {
  const toneAt = (value: number) => {
    const { container } = render(<NetworkTile lang="it" network={snapshot(value, 0)} dlHistory={[value]} ulHistory={[0]} isElectron={false} onCollapse={() => {}} />);
    return container.querySelector('[data-network-direction="download"]')?.getAttribute("data-network-tone");
  };
  expect(toneAt(300)).toBe("ok");
  expect(toneAt(1000)).toBe("warn");
  expect(toneAt(1200)).toBe("crit");
});

it("drops the speed test button so the chart keeps the full tile height", () => {
  render(<NetworkTile lang="it" network={snapshot(300, 150)} dlHistory={[100, 200, 300]} ulHistory={[50, 100, 150]} isElectron={false} onCollapse={() => {}} />);
  expect(screen.queryByRole("button", { name: "Apri Speed Test esterno" })).toBeNull();
});


it("distinguishes the two traces even when their traffic-light colors match", () => {
  const { container } = render(<NetworkTile lang="it" network={snapshot(300, 150)} dlHistory={[100, 300]} ulHistory={[50, 150]} isElectron={false} onCollapse={() => {}} />);
  const download = container.querySelector('[data-network-direction="download"]');
  const upload = container.querySelector('[data-network-direction="upload"]');
  expect(download).not.toHaveAttribute("stroke-dasharray");
  expect(upload).toHaveAttribute("stroke-dasharray", "3 2");
  expect(download).toHaveAttribute("stroke-width", "2");
  expect(upload).toHaveAttribute("stroke-width", "1.3");
  expect(container.querySelectorAll('[data-history-trace="download"] [data-history-fill]')).toHaveLength(2);
  expect(container.querySelectorAll('[data-history-trace="upload"] [data-history-fill]')).toHaveLength(0);
  expect(container.querySelector("[data-history-grid]")?.getAttribute("stroke")).toBe("var(--network-grid)");
  expect(screen.getByRole("meter", { name: "Traffico di rete" }).querySelectorAll("rect")).toHaveLength(0);
});
