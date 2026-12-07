import { createFileRoute } from "@tanstack/react-router";
import { windowsDownloadResponse } from "@/lib/desktop-release";
import { WINDOWS_RELEASE } from "@/lib/windows-release";

// Public release only: no user data, credentials, writes or caller-supplied URLs.
export const Route = createFileRoute("/api/public/download/windows")({
  server: {
    handlers: {
      GET: () => windowsDownloadResponse(WINDOWS_RELEASE),
      HEAD: () => windowsDownloadResponse(WINDOWS_RELEASE),
    },
  },
});