import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NetworkTile } from "@/components/widget/NetworkTile";
import { getXcBridge } from "@/lib/xc-bridge";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("opens the external speed test through the desktop/browser bridge", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const bridge = getXcBridge();
  const snapshot = await bridge.getTelemetry();
  const openExternal = vi.spyOn(bridge, "openExternal").mockResolvedValue(undefined);
  render(<NetworkTile lang="it" network={snapshot.network} dlHistory={[10, 20]} ulHistory={[5, 10]} isElectron={false} onCollapse={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Apri Speed Test esterno" }));
  expect(openExternal).toHaveBeenCalledExactlyOnceWith("https://www.speedtest.net/");
});

it("keeps chronological download/upload bars and current measurements inside the graph", () => {
  const { container, rerender } = render(<NetworkTile lang="it" network={{ interfaceName: "Ethernet", localIp: "", downloadKbPerSec: 300, uploadKbPerSec: 150 }} dlHistory={[100, 200, 300]} ulHistory={[50, 100, 150]} isElectron={false} onCollapse={() => {}} />);
  const meter = screen.getByRole("meter", { name: "Traffico di rete" });
  expect(meter).toContainElement(screen.getByText("↓ 2,5 Mb/s"));
  expect(meter).toContainElement(screen.getByText("↑ 1,2 Mb/s"));
  const bars = container.querySelectorAll('[data-network-direction="download"]');
  expect(bars).toHaveLength(3);
  expect(Number(bars[0]?.getAttribute("height"))).toBeCloseTo(8.192);
  expect(Number(bars[1]?.getAttribute("height"))).toBeCloseTo(16.384);
  expect(Number(bars[2]?.getAttribute("height"))).toBeCloseTo(24.576);
  rerender(<NetworkTile lang="it" network={{ interfaceName: "Ethernet", localIp: "", downloadKbPerSec: 0, uploadKbPerSec: 0 }} dlHistory={[...Array(30).fill(100), 0]} ulHistory={[...Array(30).fill(50), 0]} isElectron={true} onCollapse={() => {}} />);
  expect(container.querySelectorAll('[data-network-direction="download"]')).toHaveLength(24);
  expect(container.querySelectorAll('[data-network-direction="download"]')[23]?.getAttribute("height")).toBe("0");
});