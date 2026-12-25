# Desktop startup

- Serve packaged build-time home HTML on the unchanged loopback origin before runtime SSR; retain API handlers and support redirects so platform-specific SSR cannot block the monitor.
- Start hardware scans independently of the window; settings and telemetry still share their result, and rejected samples allow retries so unavailable sensors do not block startup.

- Prefer the stable loopback port; on EADDRINUSE reserve an OS-selected port, updating Host validation, window URL and trusted IPC together. Never connect to the occupying process.
