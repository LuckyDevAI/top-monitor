import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NetworkTile } from "@/components/widget/NetworkTile";
import { getXcBridge } from "@/lib/xc-bridge";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("opens the external speed test through the desktop/browser bridge", async () => {
  const bridge = getXcBridge();
  const snapshot = await bridge.getTelemetry();
  const openExternal = vi.spyOn(bridge, "openExternal").mockResolvedValue(undefined);
  render(<NetworkTile lang="it" network={snapshot.network} dlHistory={[10, 20]} ulHistory={[5, 10]} isElectron={false} onCollapse={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Apri Speed Test esterno" }));
  expect(openExternal).toHaveBeenCalledExactlyOnceWith("https://www.speedtest.net/");
});