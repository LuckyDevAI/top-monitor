#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
STAGE="$(mktemp -d /tmp/topmonitor-windows.XXXXXX)"
bunx vite build --config electron/build.config.ts
mkdir -p "$STAGE/app"
cp electron/main.cjs electron/preload.cjs electron/windows-telemetry.cjs electron/windows-shortcuts.cjs electron/hardware-startup.cjs electron/package.json "$STAGE/app/"
cp -r dist "$STAGE/app/dist"
[ -d electron/assets ] && cp -r electron/assets "$STAGE/app/assets"
printf '{"type":"module"}\n' > "$STAGE/app/dist/package.json"
printf 'export { default } from "./server.js";\n' > "$STAGE/app/dist/server/index.mjs"
bunx --bun @electron/packager "$STAGE/app" TOP-MONITOR --platform=win32 --arch=x64 --electron-version=45.5.0 --out="$STAGE/release" --no-asar $( [ -f electron/assets/app-icon.ico ] && echo --icon=electron/assets/app-icon.ico )
printf '\nPackaged app: %s/release/TOP-MONITOR-win32-x64\n' "$STAGE"
printf 'Verify the package, create the ZIP, upload with lovable-assets, then update src/lib/windows-release.ts and publish.\n'