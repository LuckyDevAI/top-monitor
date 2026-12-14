import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);

type LaunchTargetModule = {
  createLaunchTargetHandler: (options: {
    getWindow: () => unknown;
    isTrustedUrl: (url: string) => boolean;
    runDesktopShortcut: ReturnType<typeof vi.fn>;
    platform?: string;
    fileSystem: { existsSync: (target: string) => boolean };
    shell: { openExternal: ReturnType<typeof vi.fn>; openPath: ReturnType<typeof vi.fn> };
    launch: ReturnType<typeof vi.fn>;
  }) => (event: unknown, payload: unknown) => Promise<{ ok: boolean; message?: string }>;
};

function setup(modulePath: string) {
  const { createLaunchTargetHandler } = require(modulePath) as LaunchTargetModule;
  const mainFrame = { url: "http://127.0.0.1:20000/" };
  const webContents = { mainFrame };
  const window = { webContents, isDestroyed: () => false };
  const event = { sender: webContents, senderFrame: mainFrame };
  const launch = vi.fn(() => ({ once: vi.fn(), unref: vi.fn() }));
  const shell = { openExternal: vi.fn(async () => {}), openPath: vi.fn(async () => "") };
  const runDesktopShortcut = vi.fn(async () => ({ ok: true }));
  const handler = createLaunchTargetHandler({
    getWindow: () => window,
    isTrustedUrl: (url) => url === mainFrame.url,
    runDesktopShortcut,
    platform: "win32",
    fileSystem: { existsSync: () => false },
    shell,
    launch,
  });
  return { handler, event, launch, shell, runDesktopShortcut };
}

for (const modulePath of ["../../electron/launch-target.cjs", "../../desktop/launch-target.cjs"]) {
  describe(modulePath, () => {
    it("rejects requests from another window or a subframe", async () => {
      const { handler, event, launch, shell } = setup(modulePath);
      expect(await handler({ ...event, sender: {} }, { kind: "app", target: "wt.exe" })).toMatchObject({ ok: false });
      expect(await handler({ ...event, senderFrame: {} }, { kind: "app", target: "wt.exe" })).toMatchObject({ ok: false });
      expect(launch).not.toHaveBeenCalled();
      expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it("never sends command text through a Windows shell", async () => {
      const { handler, event, launch } = setup(modulePath);
      await handler(event, { kind: "app", target: "notepad.exe & calc.exe" });
      expect(launch).toHaveBeenCalledTimes(1);
      expect(launch).toHaveBeenCalledWith(
        "notepad.exe & calc.exe",
        [],
        expect.objectContaining({ shell: false }),
      );
    });

    it("still launches a configured executable without a shell", async () => {
      const { handler, event, launch } = setup(modulePath);
      expect(await handler(event, { kind: "app", target: "wt.exe" })).toEqual({ ok: true });
      expect(launch).toHaveBeenCalledWith(
        "wt.exe",
        [],
        expect.objectContaining({ shell: false }),
      );
    });

    it("allows HTTP links but rejects local-file links", async () => {
      const { handler, event, shell, launch } = setup(modulePath);
      expect(await handler(event, { kind: "url", target: "https://apprentice.technology" })).toEqual({ ok: true });
      expect(shell.openExternal).toHaveBeenCalledWith("https://apprentice.technology/");
      expect(await handler(event, { kind: "url", target: "file:///C:/Windows/System32/cmd.exe" })).toMatchObject({ ok: false });
      expect(launch).not.toHaveBeenCalled();
    });
  });
}

it("includes the launch protection in every desktop package", () => {
  expect(readFileSync("electron/package-windows.sh", "utf8")).toContain("electron/launch-target.cjs");
  expect(readFileSync("electron/package-releases.sh", "utf8")).toContain("electron/launch-target.cjs");
  const desktopPackage = JSON.parse(readFileSync("desktop/package.json", "utf8")) as {
    build: { files: string[] };
  };
  expect(desktopPackage.build.files).toContain("launch-target.cjs");
});
