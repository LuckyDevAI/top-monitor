#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
STAGE="$(mktemp -d /tmp/topmonitor-windows.XXXXXX)"
bunx vite build --config electron/build.config.ts
mkdir -p "$STAGE/app"
cp electron/main.cjs electron/preload.cjs electron/loopback-server.cjs electron/windows-telemetry.cjs electron/windows-shortcuts.cjs electron/hardware-startup.cjs electron/launch-target.cjs electron/package.json "$STAGE/app/"
cp electron/hardware-privacy.cjs electron/slow-sensors.cjs "$STAGE/app/"
cp -r dist "$STAGE/app/dist"
[ -d electron/assets ] && cp -r electron/assets "$STAGE/app/assets"
printf '{"type":"module"}\n' > "$STAGE/app/dist/package.json"
printf 'export { default } from "./server.js";\n' > "$STAGE/app/dist/server/index.mjs"
node -e '
  const fs = require("node:fs");
  const path = require("node:path");
  const { pathToFileURL } = require("node:url");
  (async () => {
    const appDir = process.argv[1];
    const mod = (await import(pathToFileURL(path.join(appDir, "dist", "server", "index.mjs")).href)).default;
    const res = await mod.fetch(new Request("http://127.0.0.1/", { headers: { accept: "text/html" } }), {}, { waitUntil() {}, passThroughOnException() {} });
    const html = await res.text();
    if (res.status !== 200 || !html.includes("TOP MONITOR")) {
      throw new Error("Failed to prerender desktop fallback HTML (status " + res.status + ")");
    }
    fs.writeFileSync(path.join(appDir, "dist", "client", "index.html"), html, "utf8");
  })().catch((err) => { console.error(err); process.exit(1); });
' "$STAGE/app"
bunx --bun @electron/packager "$STAGE/app" TOP-MONITOR --platform=win32 --arch=x64 --electron-version=45.5.0 --out="$STAGE/release" --no-asar $( [ -f electron/assets/app-icon.ico ] && echo --icon=electron/assets/app-icon.ico )
printf '\nPackaged app: %s/release/TOP-MONITOR-win32-x64\n' "$STAGE"
printf 'Verify the package, create the ZIP, upload with lovable-assets, then update src/lib/windows-release.ts and publish.\n'