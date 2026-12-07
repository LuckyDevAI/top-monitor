import { createFileRoute } from "@tanstack/react-router";
import { WINDOWS_RELEASE } from "@/lib/windows-release";

// Public release metadata only: no user data, credentials or writes.
export const Route = createFileRoute("/api/public/version")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store" } }),
      GET: () =>
        Response.json(
          { windows: WINDOWS_RELEASE.version },
          { headers: { "Cache-Control": "no-store, max-age=0", "Access-Control-Allow-Origin": "*" } },
        ),
    },
  },
});
