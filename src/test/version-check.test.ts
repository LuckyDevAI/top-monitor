import { describe, expect, it } from "vitest";
import { isNewerVersion } from "@/lib/desktop-release";

describe("isNewerVersion", () => {
  it("detects a newer published version", () => {
    expect(isNewerVersion("1.0.5", "1.0.4")).toBe(true);
    expect(isNewerVersion("1.1", "1.0.9")).toBe(true);
  });
  it("does not offer the same or an older version", () => {
    expect(isNewerVersion("1.0.4", "1.0.4")).toBe(false);
    expect(isNewerVersion("1.0.3", "1.0.4")).toBe(false);
  });
});
