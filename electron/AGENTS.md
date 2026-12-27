# Desktop startup

- Serve packaged build-time home HTML on the unchanged loopback origin before runtime SSR; retain API handlers and support redirects so platform-specific SSR cannot block the monitor.
- Start hardware scans independently of the window; settings and telemetry still share their result, and rejected samples allow retries so unavailable sensors do not block startup.

- Prefer the stable loopback port; on EADDRINUSE reserve an OS-selected port, updating Host validation, window URL and trusted IPC together. Never connect to the occupying process.

- **Cross-platform Electron loopback wrapper (`electron/`)**: `electron/main.cjs` and `electron/preload.cjs` serve the compiled TanStack Start bundle over `http://127.0.0.1` and expose native OS telemetry (`window.xc`) with zero runtime npm dependencies so `@electron/packager` produces standalone Windows, Linux, and macOS builds.
- **Windows native telemetry (`electron/windows-telemetry.cjs`)**: Poll hardware every second with an in-flight guard using `nvidia-smi` when present and language-independent WMI/CIM counters (`Win32_PerfRawData_PerfDisk_LogicalDisk`, `Win32_PerfFormattedData_GPUPerformanceCounters_*`, `Get-PhysicalDisk`, registry 64-bit `qwMemorySize`) so localized Italian Windows builds read real GPU, Disk I/O, and physical drive types without UAC or npm dependencies.

- **GitHub releases (`.github/workflows/desktop-release.yml`)**: One Linux job runs `package-releases.sh all` and publishes with the per-run `GITHUB_TOKEN` when `electron/package.json` version changes on main or a matching `vX.Y.Z` tag is pushed; keep the script runnable both there and in the sandbox, and never add stored credentials.
