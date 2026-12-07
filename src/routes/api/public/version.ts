import { createFileRoute } from "@tanstack/react-router";
import { WINDOWS_RELEASE } from "@/lib/windows-release";

// Public release metadata only: no user data, credentials or writes.
export const Route = createFileRoute("/api/public/version")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { windows: WINDOWS_RELEASE.version },
          { headers: { "Cache-Control": "no-store, max-age=0", "Access-Control-Allow-Origin": "*" } },
        ),
    },
  },
});
