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

it("keeps chronological download/upload bars and current measurements inside the graph", () => {
  const { container, rerender } = render(<NetworkTile lang="it" network={snapshot(300, 150)} dlHistory={[100, 200, 300]} ulHistory={[50, 100, 150]} isElectron={false} onCollapse={() => {}} />);
  const meter = screen.getByRole("meter", { name: "Traffico di rete" });
  expect(meter).toContainElement(screen.getByText("↓ 2 Mb"));
  expect(meter).toContainElement(screen.getByText("↑ 1 Mb"));
  const bars = container.querySelectorAll('[data-network-direction="download"]');
  expect(bars).toHaveLength(3);
  expect(Number(bars[0]?.getAttribute("height"))).toBeCloseTo(8.192);
  expect(Number(bars[1]?.getAttribute("height"))).toBeCloseTo(16.384);
  expect(Number(bars[2]?.getAttribute("height"))).toBeCloseTo(24.576);
  rerender(<NetworkTile lang="it" network={snapshot(0, 0)} dlHistory={[...Array(30).fill(100), 0]} ulHistory={[...Array(30).fill(50), 0]} isElectron={true} onCollapse={() => {}} />);
  expect(container.querySelectorAll('[data-network-direction="download"]')).toHaveLength(24);
  expect(container.querySelectorAll('[data-network-direction="download"]')[23]?.getAttribute("height")).toBe("0");
});

it("colors the bars with the same traffic-light palette used by CPU, GPU and RAM", () => {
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
