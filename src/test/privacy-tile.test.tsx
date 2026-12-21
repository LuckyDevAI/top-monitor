import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrivacyTile } from "@/components/widget/PrivacyTile";
import { unavailablePrivacyReport } from "@/lib/hardware-privacy";
const scan = vi.hoisted(() => vi.fn());
vi.mock("@/lib/xc-bridge", () => ({ getXcBridge: () => ({ isElectron: false, scanHardwarePrivacy: scan }) }));
afterEach(() => { cleanup(); scan.mockReset(); });
it("never scans automatically and shows browser limits after explicit start", async () => {
  scan.mockResolvedValue(unavailablePrivacyReport("browser"));
  render(<PrivacyTile lang="it" onCollapse={() => {}} />);
  expect(screen.getByText("Da verificare")).toBeVisible();
  expect(scan).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Apri controllo privacy" }));
  expect(scan).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Avvia scansione" }));
  expect(await screen.findByText(/Il browser non può controllare/)).toBeVisible();
  expect(scan).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Tutto OK")).not.toBeInTheDocument();
});