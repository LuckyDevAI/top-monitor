const fs = require("node:fs");
const { spawn } = require("node:child_process");

function isTrustedMainFrame(event, window, isTrustedUrl) {
  return Boolean(
    window &&
      !window.isDestroyed() &&
      event?.sender === window.webContents &&
      event?.senderFrame &&
      event.senderFrame === window.webContents.mainFrame &&
      isTrustedUrl(event.senderFrame.url),
  );
}

function parseHttpUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function createLaunchTargetHandler({
  getWindow,
  isTrustedUrl,
  runDesktopShortcut,
  platform = process.platform,
  fileSystem = fs,
  shell,
  launch = spawn,
}) {
  return async function handleLaunchTarget(event, payload) {
    const window = getWindow();
    if (!isTrustedMainFrame(event, window, isTrustedUrl)) {
      return { ok: false, message: "Origine della richiesta non autorizzata." };
    }

    const kind = payload?.kind;
    const target = typeof payload?.target === "string" ? payload.target.trim() : "";
    if (!target || /[\0\r\n]/.test(target)) {
      return { ok: false, message: "Destinazione non valida." };
    }

    try {
      if (kind === "url") {
        const url = parseHttpUrl(target);
        if (!url) return { ok: false, message: "Solo collegamenti HTTP o HTTPS sono consentiti." };
        await shell.openExternal(url);
        return { ok: true };
      }

      if (kind !== "app") return { ok: false, message: "Tipo di collegamento non valido." };

      if (target.startsWith("desktop:")) {
        return runDesktopShortcut(target.slice(8), { platform, window });
      }

      if (platform === "win32" && target.toLowerCase() === "win+r") {
        launch("explorer.exe", ["shell:::{2559a1f3-21d7-11d4-bdaf-00c04f60b9f0}"], {
          detached: true,
          stdio: "ignore",
          shell: false,
          windowsHide: true,
        }).unref();
        return { ok: true };
      }

      if (fileSystem.existsSync(target)) {
        const error = await shell.openPath(target);
        return { ok: !error, message: error || undefined };
      }

      // Launch exactly one executable with no arguments and never through a shell.
      const child = launch(target, [], {
        detached: true,
        stdio: "ignore",
        shell: false,
        windowsHide: true,
      });
      child.once("error", () => {});
      child.unref();
      return { ok: true };
    } catch (error) {
      return { ok: false, message: String(error) };
    }
  };
}

module.exports = { createLaunchTargetHandler, isTrustedMainFrame, parseHttpUrl };
