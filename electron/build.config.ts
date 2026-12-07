import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Desktop serves the fetch bundle in-process, not a Cloudflare Worker.
export default defineConfig({
  nitro: false,
  vite: { ssr: { noExternal: true } },
  tanstackStart: { server: { entry: "server" } },
});