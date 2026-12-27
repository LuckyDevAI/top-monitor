#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:-all}"
[[ "$TARGET" == all || "$TARGET" == windows ]] || exit 2
VERSION="$(node -p 'require("./electron/package.json").version')"
STAGE="/tmp/topmonitor-desktop-v${VERSION}"
RELEASE="$STAGE/release"
ARCHIVES="$STAGE/archives"
rm -rf "$STAGE"
mkdir -p "$STAGE/app" "$RELEASE" "$ARCHIVES"

bunx vite build --config electron/build.config.ts --outDir "$STAGE/dist"
cp electron/main.cjs electron/preload.cjs electron/loopback-server.cjs electron/windows-telemetry.cjs electron/windows-shortcuts.cjs electron/hardware-startup.cjs electron/launch-target.cjs electron/package.json "$STAGE/app/"
cp electron/hardware-privacy.cjs electron/slow-sensors.cjs "$STAGE/app/"
cp -r "$STAGE/dist" "$STAGE/app/dist"
[ ! -d electron/assets ] || cp -r electron/assets "$STAGE/app/assets"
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

package_target() {
  local platform="$1"
  local arch="$2"
  local icon_args=()
  if [ "$platform" = "win32" ] && [ -f electron/assets/app-icon.ico ]; then
    icon_args=(--icon=electron/assets/app-icon.ico)
  fi
  bunx --bun @electron/packager "$STAGE/app" TOP-MONITOR \
    --platform="$platform" --arch="$arch" --electron-version=45.5.0 \
    --out="$RELEASE" --no-asar "${icon_args[@]}"
}

package_target win32 x64
if [ "$TARGET" = all ]; then
  package_target darwin arm64
  package_target darwin x64
  package_target linux x64
fi

verify_app() {
  local packaged_app="$1"
  test -f "$packaged_app/launch-target.cjs"
  cmp electron/launch-target.cjs "$packaged_app/launch-target.cjs"
  test ! -e "$packaged_app/.env"
  grep -q '"version": "'"$VERSION"'"' "$packaged_app/package.json"
}

verify_app "$RELEASE/TOP-MONITOR-win32-x64/resources/app"
if [ "$TARGET" = all ]; then
verify_app "$RELEASE/TOP-MONITOR-darwin-arm64/TOP-MONITOR.app/Contents/Resources/app"
verify_app "$RELEASE/TOP-MONITOR-darwin-x64/TOP-MONITOR.app/Contents/Resources/app"
verify_app "$RELEASE/TOP-MONITOR-linux-x64/resources/app"
fi

(
  cd "$RELEASE"
  zip -qry "$ARCHIVES/TOP-MONITOR-Windows-v${VERSION}.zip" TOP-MONITOR-win32-x64
  if [ "$TARGET" = all ]; then
  zip -qry "$ARCHIVES/TOP-MONITOR-macOS-Apple-Silicon-v${VERSION}.zip" TOP-MONITOR-darwin-arm64
  zip -qry "$ARCHIVES/TOP-MONITOR-macOS-Intel-v${VERSION}.zip" TOP-MONITOR-darwin-x64
  tar -czf "$ARCHIVES/TOP-MONITOR-Linux-v${VERSION}.tar.gz" TOP-MONITOR-linux-x64
  fi
)

unzip -t "$ARCHIVES/TOP-MONITOR-Windows-v${VERSION}.zip" >/dev/null
if [ "$TARGET" = all ]; then
unzip -t "$ARCHIVES/TOP-MONITOR-macOS-Apple-Silicon-v${VERSION}.zip" >/dev/null
unzip -t "$ARCHIVES/TOP-MONITOR-macOS-Intel-v${VERSION}.zip" >/dev/null
tar -tzf "$ARCHIVES/TOP-MONITOR-Linux-v${VERSION}.tar.gz" >/dev/null
fi

python3 electron/installer-manifest.py "$RELEASE/TOP-MONITOR-win32-x64" > "$STAGE/uninstall-files.nsh"
# GitHub runners install NSIS from apt; the Lovable sandbox gets it from nix.
MAKENSIS=(makensis)
command -v makensis >/dev/null 2>&1 || MAKENSIS=(nix shell nixpkgs#nsis -c makensis)
"${MAKENSIS[@]}" -DVERSION="$VERSION" \
  -DUNINSTALL_MANIFEST="$STAGE/uninstall-files.nsh" \
  -DAPPDIR="$RELEASE/TOP-MONITOR-win32-x64" \
  -DOUTPUT="$ARCHIVES/TOP-MONITOR-Windows-Setup-v${VERSION}.exe" electron/installer.nsi
test -s "$ARCHIVES/TOP-MONITOR-Windows-Setup-v${VERSION}.exe"

(
  cd "$ARCHIVES"
  sha256sum ./* | tee SHA256SUMS.txt
  ls -lh ./*
)
printf '\nVerified archives: %s\n' "$ARCHIVES"
