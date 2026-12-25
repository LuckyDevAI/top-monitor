import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error CommonJS desktop helper
import loopback from "../../electron/loopback-server.cjs";

const { createLoopbackHandler, createStartupLogger, buildClientFallbackHtml } = loopback;

const tempDirs: string[] = [];

function makeClientFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "topmonitor-loopback-"));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  fs.writeFileSync(path.join(dir, "assets", "main-abc123.js"), "console.log('ok');", "utf8");
  fs.writeFileSync(path.join(dir, "assets", "styles-def456.css"), "body{background:#12151e}", "utf8");
  return dir;
}

function listenHandler(handler: http.RequestListener): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: typeof addr === "object" && addr ? addr.port : 0 });
    });
  });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("electron loopback server", () => {
  it("serves static assets directly via fs streams with MIME and range support", async () => {
    const clientDir = makeClientFixture();
    const hostRef = { value: "" };
    const handler = (req: http.IncomingMessage, res: http.ServerResponse) =>
      createLoopbackHandler({
        host: hostRef.value,
        clientDir,
        loadServer: async () => ({ fetch: async () => new Response("ok") }),
      })(req, res);
    const { server, port } = await listenHandler(handler);
    hostRef.value = `127.0.0.1:${port}`;
    try {
      const jsRes = await fetch(`http://127.0.0.1:${port}/assets/main-abc123.js`);
      expect(jsRes.status).toBe(200);
      expect(jsRes.headers.get("content-type")).toContain("application/javascript");
      expect(await jsRes.text()).toBe("console.log('ok');");

      const rangeRes = await fetch(`http://127.0.0.1:${port}/assets/styles-def456.css`, {
        headers: { range: "bytes=0-3" },
      });
      expect(rangeRes.status).toBe(206);
      expect(await rangeRes.text()).toBe("body");
    } finally {
      server.close();
    }
  });

  it("falls back to client HTML and writes startup.log when SSR returns 500 or throws", async () => {
    const clientDir = makeClientFixture();
    const logPath = path.join(clientDir, "startup.log");
    const logger = createStartupLogger(() => logPath);
    const hostRef = { value: "" };
    let shouldThrow = false;
    const handler = (req: http.IncomingMessage, res: http.ServerResponse) =>
      createLoopbackHandler({
        host: hostRef.value,
        clientDir,
        logger,
        loadServer: async () => ({
          fetch: async () => {
            if (shouldThrow) throw new Error("SSR exploded");
            return new Response("This page didn't load", { status: 500 });
          },
        }),
      })(req, res);
    const { server, port } = await listenHandler(handler);
    hostRef.value = `127.0.0.1:${port}`;
    try {
      const res500 = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: "text/html" } });
      expect(res500.status).toBe(200);
      expect(res500.headers.get("x-topmonitor-fallback")).toBe("client-csr");
      const html = await res500.text();
      expect(html).toContain("/assets/main-abc123.js");
      expect(html).toContain("/assets/styles-def456.css");

      shouldThrow = true;
      const resThrow = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: "text/html" } });
      expect(resThrow.status).toBe(200);
      expect(resThrow.headers.get("x-topmonitor-fallback")).toBe("client-csr");

      const logText = fs.readFileSync(logPath, "utf8");
      expect(logText).toContain("HTTP 500");
      expect(logText).toContain("SSR exploded");
      expect(buildClientFallbackHtml(clientDir)).toContain("TOP MONITOR");
    } finally {
      server.close();
    }
  });
});
describe("packaged desktop home", () => {
  it("serves packaged HTML without loading a broken or hanging runtime server, including reloads", async () => {
    const clientDir = makeClientFixture();
    const html = '<!doctype html><html><body>TOP MONITOR<script type="module" src="/assets/main-abc123.js"></script></body></html>';
    fs.writeFileSync(path.join(clientDir, "index.html"), html);
    const hostRef = { value: "" };
    let serverLoads = 0;
    const { server, port } = await listenHandler((req, res) => createLoopbackHandler({
      host: hostRef.value, clientDir, localHome: true,
      loadServer: async () => { serverLoads++; throw new Error("Windows SSR unavailable"); },
    })(req, res));
    hostRef.value = `127.0.0.1:${port}`;
    try {
      for (const suffix of ["/", "/?retry=1"]) {
        const response = await fetch(`http://${hostRef.value}${suffix}`);
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.text()).toBe(html);
      }
      expect(serverLoads).toBe(0);
      const support = await fetch(`http://${hostRef.value}/support`, { redirect: "manual" });
      expect(support.status).toBe(302);
      const api = await fetch(`http://${hostRef.value}/api/test`);
      expect(api.status).toBe(500);
      expect(serverLoads).toBe(1);
      const denied = await fetch(`http://${hostRef.value}/`, { headers: { "sec-fetch-site": "cross-site" } });
      expect(denied.status).toBe(403);
    } finally { server.close(); }
  });

  it("provides Italian recovery when the package has no local page or entry", async () => {
    const clientDir = makeClientFixture();
    fs.rmSync(path.join(clientDir, "assets"), { recursive: true });
    const hostRef = { value: "" };
    const { server, port } = await listenHandler((req, res) => createLoopbackHandler({
      host: hostRef.value, clientDir, localHome: true,
    })(req, res));
    hostRef.value = `127.0.0.1:${port}`;
    try {
      const response = await fetch(`http://${hostRef.value}/`);
      expect(response.status).toBe(503);
      const html = await response.text();
      expect(html).toContain("Estrai di nuovo il pacchetto completo");
      expect(html).toContain("Riprova");
    } finally { server.close(); }
  });
});
