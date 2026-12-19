import { createFileRoute } from "@tanstack/react-router";
import { desktopDownloadResponse } from "@/lib/desktop-release";
import { WINDOWS_SETUP_RELEASE } from "@/lib/windows-release";

// Public, verified release only. No private data, writes or caller-supplied URLs.
export const Route = createFileRoute("/api/public/download/windows-setup")({
 server: { handlers: {
  GET: () => desktopDownloadResponse(WINDOWS_SETUP_RELEASE, "Windows installer"),
  HEAD: () => desktopDownloadResponse(WINDOWS_SETUP_RELEASE, "Windows installer"),
 } },
});