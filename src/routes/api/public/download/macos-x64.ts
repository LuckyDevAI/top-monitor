import { createFileRoute } from "@tanstack/react-router";
import { desktopDownloadResponse } from "@/lib/desktop-release";
import { DESKTOP_RELEASES } from "@/lib/windows-release";

// Public release only: no user data, credentials, writes or caller-supplied URLs.
export const Route = createFileRoute("/api/public/download/macos-x64")({
  server: {
    handlers: {
      GET: () => desktopDownloadResponse(DESKTOP_RELEASES["macos-x64"], "macos-x64"),
      HEAD: () => desktopDownloadResponse(DESKTOP_RELEASES["macos-x64"], "macos-x64"),
    },
  },
});
