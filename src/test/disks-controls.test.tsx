import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DisksTile } from "@/components/widget/StorageThermalTiles";

afterEach(cleanup);

it("keeps compact USB, SMART, refresh and collapse controls independently operable", () => {
  const onToggleRemovable = vi.fn();
  const onToggleSmart = vi.fn();
  const onRefresh = vi.fn();
  const onCollapse = vi.fn();
  render(<DisksTile lang="it" disks={[]} smartDrives={[]} includeRemovable={false} smartEnabled={true}
    onToggleRemovable={onToggleRemovable} onToggleSmart={onToggleSmart}
    onRefresh={onRefresh} onCollapse={onCollapse} onOpenDrive={() => {}} />);
  const usb = screen.getByRole("button", { name: "Includi dischi USB / SD" });
  const smart = screen.getByRole("button", { name: "Temperature dischi SMART (ogni 5s)" });
  expect(usb).toHaveAttribute("aria-pressed", "false");
  expect(smart).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(usb);
  fireEvent.click(smart);
  fireEvent.click(screen.getByRole("button", { name: "Aggiorna" }));
  fireEvent.click(screen.getByRole("button", { name: "Riduci e disattiva Dischi & Temp" }));
  expect(onToggleRemovable).toHaveBeenCalledExactlyOnceWith(true);
  expect(onToggleSmart).toHaveBeenCalledExactlyOnceWith(false);
  expect(onRefresh).toHaveBeenCalledTimes(1);
  expect(onCollapse).toHaveBeenCalledTimes(1);
});