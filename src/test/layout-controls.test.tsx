import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LayoutControls } from "@/components/widget/LayoutControls";
import { MODULE_ORDER } from "@/lib/i18n";
import { formatLayoutTimestamp } from "@/lib/module-layout";

afterEach(cleanup);

it("shows only the latest five dates newest first and restores their original history index", () => {
  const entries = Array.from({ length: 10 }, (_, i) => ({
    order: [...MODULE_ORDER], savedAt: new Date(2026, 11, 21, 9, i, 0).getTime(),
  }));
  const onSelect = vi.fn();
  render(<LayoutControls history={{ entries, index: 9 }} lang="it" onSelect={onSelect} />);
  const options = screen.getAllByRole("option");
  expect(options).toHaveLength(5);
  expect(options.map((option) => option.textContent)).toEqual(
    entries.slice(-5).reverse().map((entry) => formatLayoutTimestamp(entry.savedAt, "it")),
  );
  fireEvent.click(options[4]!);
  expect(onSelect).toHaveBeenCalledWith(5);
});