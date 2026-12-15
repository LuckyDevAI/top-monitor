<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture Decisions

- **Native startup**: Await shared `hardware-startup.cjs` scans before initial settings/telemetry in both wrappers to prevent first-launch discovery races.

- **Single-source distribution**: Apprentice embeds the published monitor rather than copied UI; `/api/public/download/windows` redirects without caching to a checked project-owned asset from `windows-release.ts`. Update this manifest only after packaging and integrity verification; installed desktop ZIPs require a fresh download, not automatic updates.
- **Desktop build**: Use `electron/build.config.ts` (Nitro off) for the in-process server; never ship secrets or alter web config. Compare updates with `desktop-app-version.ts`, not the bundled release manifest.

- **Network visualization**: Use `network-scale.ts` for shared history-based limits and KiB/s → decimal bit rates, expanding above the largest tier. The trial wave uses max(download, upload), not their sum, divided by the scale. Keep exact square height; GPU/RAM reuse `WaveFillBackdrop` without changing telemetry.
- **Active network telemetry**: On Windows, select an up adapter using the preferred default route and read its description and byte counters together on each sample in both Electron wrappers; this prevents displaying one adapter while graphing another and handles adapter changes.
- **Network presentation**: Keep the network tile isolated from compute tiles, pass the bridge environment from the page, and open external speed tests through `window.xc` so simulated browser data is not mistaken for native telemetry.
- **Digital sensor primitives (`src/components/widget/DigitalSensors.tsx`)**: Share SVG arc gauges, liquid wave fills, storage pie charts, battery capsules, and circular rings across tiles using semantic CSS tokens so square modules stay legible within the requested fixed footprint.

- **Time-zone city selection**: Resolve user-entered cities through Open-Meteo geocoding and store city IDs plus IANA zones and the eight-entry recent list together through `window.xc` settings; this supports DST-correct clocks and device-local persistence without a server.

- **Device-local module layouts**: Persist order, ten timestamped layouts and orientation through `window.xc`; dnd-kit supports pointer, touch and keyboard. Use fixed two/three-column or row presets, matching browser/native defaults and preserving saved settings. Keep support tickets in the support center.

- **Transparent `window.xc` desktop bridge (`src/lib/xc-bridge.ts`)**: All UI tiles talk exclusively through `getXcBridge()`, which delegates to Electron's `window.xc` when present and falls back to a stateful browser hardware simulator in web preview so both environments share identical UI code.
- **Simulated web hardware profile & Run shortcut**: Store user-customized web preview hardware labels (`simulatedHardware`) and the `Esegui` (`win+r`) Stream Deck shortcut in widget settings; desktop wrappers map `win+r` to Windows' native Run dialog CLSID (`shell:::{2559a1f3-21d7-11d4-bdaf-00c04f60b9f0}`).
- **Support center & Cloud AI threads (`/support`, `/support/$threadId`, `/api/support-chat`)**: Keep quick-start guide, bilingual IT/EN FAQs (with no-refund account deletion disclosure), and protected ticket intake (`support_tickets`, zero exposed emails) publicly reachable while scoping multi-thread AI conversations (`support_threads`, `support_messages`) and legal first-login consent (`profiles`) to authenticated users via RLS and streaming `openai/gpt-6.1-sol` Responses server-side.
- **Isolated Electron + .NET 8 sidecar directory (`desktop/`)**: Desktop packaging (`package.json`, `main.js`, `preload.js`, `sensors.js`, and `sidecar/XC.Sensors`) lives under `desktop/` so Windows Electron 33 / `electron-builder` dependencies do not conflict with the TanStack Start web bundle.
- **Cross-platform Electron loopback wrapper (`electron/`)**: `electron/main.cjs` and `electron/preload.cjs` serve the compiled TanStack Start bundle over `http://127.0.0.1` and expose native OS telemetry (`window.xc`) with zero runtime npm dependencies so `@electron/packager` produces standalone Windows, Linux, and macOS builds.
- **Windows native telemetry (`electron/windows-telemetry.cjs`)**: Poll hardware every 5 seconds with an in-flight guard using `nvidia-smi` when present and language-independent WMI/CIM counters (`Win32_PerfRawData_PerfDisk_LogicalDisk`, `Win32_PerfFormattedData_GPUPerformanceCounters_*`, `Get-PhysicalDisk`, registry 64-bit `qwMemorySize`) so localized Italian Windows builds read real GPU, Disk I/O, and physical drive types without UAC or npm dependencies.

- **Independent compute tiles**: Keep `cpu`, `gpu` and `ram` as independent one-square modules with separate enable flags and sortable positions. Expand old combined layout entries in place and merge missing enable flags from defaults so existing desktop settings remain usable. CPU/GPU GHz must come from reported clocks, with null for inaccessible readings, never estimated browser frequencies.

- **Native shortcuts & launches**: Nine desktop commands stay single-square. Identical `windows-shortcuts.cjs` and `launch-target.cjs` in both wrappers preserve minimize/SendInput/restore behavior, allow only trusted main frames, fixed shortcuts, HTTP(S) or one executable with `shell:false`, and ship in both packages; never interpolate renderer input into shells.

- **Footprints**: singles 100², Network 100×200, Calendar 100×200, Deck 200×100, Disks 200²; gaps excluded; drags scale proportionally.

- **Status tile**: thresholds live in tested `src/lib/sensor-status.ts`; tile samples telemetry every 60 s.

- **Expansion**: Persist reopened IDs separately; append below unchanged vertical/horizontal base placements. Clear grouping on explicit drag/layout selection.
- **SS1**: Shared default order in browser/native wrappers; status stays right below tall network. Preserve saved settings.
- **Calendar**: Validate VCALENDAR before parsing; cache by feed URL. Personal Google OAuth waits for a linked connector client.

- **OMNI**: Six menu sections; persist locale/theme through xc with explicit English fallback. Use real fullscreen/maximize, trusted main-frame IPC, and server password verification for account deletion.
