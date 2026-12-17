import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CollapsedModulesDock } from "@/components/widget/ModuleControls";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps inactive sensors hidden until the upward panel is opened", () => {
  const onExpand = vi.fn();
  render(<CollapsedModulesDock lang="it" closedIds={["gpu", "ram"]} onExpand={onExpand} />);
  const trigger = screen.getByRole("button", { name: "Altri sensori" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("button", { name: "Apri e attiva GPU" })).not.toBeInTheDocument();
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("dialog", { name: "Altri sensori" })).toHaveAttribute("data-side", "top");
  fireEvent.click(screen.getByRole("button", { name: "Apri e attiva GPU" }));
  expect(onExpand).toHaveBeenCalledExactlyOnceWith("gpu");
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});

it("closes after the last inactive sensor is enabled and disappears when none remain", () => {
  const onExpand = vi.fn();
  const { rerender } = render(<CollapsedModulesDock lang="it" closedIds={["gpu"]} onExpand={onExpand} />);
  fireEvent.click(screen.getByRole("button", { name: "Altri sensori" }));
  fireEvent.click(screen.getByRole("button", { name: "Apri e attiva GPU" }));
  expect(screen.getByRole("button", { name: "Altri sensori" })).toHaveAttribute("aria-expanded", "false");
  expect(onExpand).toHaveBeenCalledExactlyOnceWith("gpu");
  rerender(<CollapsedModulesDock lang="it" closedIds={[]} onExpand={onExpand} />);
  expect(screen.queryByRole("button", { name: "Altri sensori" })).not.toBeInTheDocument();
});