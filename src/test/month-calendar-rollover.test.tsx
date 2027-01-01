import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MonthCalendarTile } from "@/components/widget/MonthCalendarTile";

beforeEach(() => {
 vi.useFakeTimers();
 vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("moves from December 2026 to January 2027 while the app stays open", () => {
 const { container } = render(<MonthCalendarTile language="it" onCollapse={() => {}} />);
 expect(screen.getByText("dic 26")).toBeInTheDocument();
 act(() => { vi.advanceTimersByTime(60000); });
 expect(screen.getByText("gen 27")).toBeInTheDocument();
 expect(screen.getByText("venerdì 01/01/2027")).toBeInTheDocument();
 expect(container.querySelector('[data-today="true"]')).toHaveAttribute("data-outside", "false");
});

it("keeps a manually browsed month while updating today's date", () => {
 render(<MonthCalendarTile language="it" onCollapse={() => {}} />);
 fireEvent.click(screen.getByRole("button", { name: "Mese precedente" }));
 act(() => { vi.advanceTimersByTime(60000); });
 expect(screen.getByText("nov 26")).toBeInTheDocument();
 expect(screen.getByText("venerdì 01/01/2027")).toBeInTheDocument();
});

it("resumes automatic rollover after navigating back to the current month", () => {
 render(<MonthCalendarTile language="it" onCollapse={() => {}} />);
 fireEvent.click(screen.getByRole("button", { name: "Mese precedente" }));
 fireEvent.click(screen.getByRole("button", { name: "Mese successivo" }));
 act(() => { vi.advanceTimersByTime(60000); });
 expect(screen.getByText("gen 27")).toBeInTheDocument();
});

it("catches up immediately when the window regains focus after sleep", () => {
 render(<MonthCalendarTile language="it" onCollapse={() => {}} />);
 vi.setSystemTime(new Date(2027, 1, 1, 9));
 fireEvent.focus(window);
 expect(screen.getByText("feb 27")).toBeInTheDocument();
 expect(screen.getByText("lunedì 01/02/2027")).toBeInTheDocument();
});