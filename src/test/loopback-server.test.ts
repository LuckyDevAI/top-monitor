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
      expect(support.headers.get("location")).toBe("https://top-monitor.lovable.app/support");
      const thread = await fetch(`http://${hostRef.value}/support/thread-id?lang=it`, { redirect: "manual" });
      expect(thread.status).toBe(302);
      expect(thread.headers.get("location")).toBe("https://top-monitor.lovable.app/support/thread-id?lang=it");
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

describe("loopback port collision", () => {
  it("keeps the preferred port when it is available", async () => {
    const server = http.createServer((_req, res) => res.end("TOP MONITOR"));
    try {
      const port = await loopback.listenLoopback(server, 0);
      expect(port).toBeGreaterThan(0);
      expect((server.address() as { address: string }).address).toBe("127.0.0.1");
      expect(await (await fetch(`http://127.0.0.1:${port}/`)).text()).toBe("TOP MONITOR");
    } finally { server.close(); }
  });

  it("reserves another port without disturbing the occupant, validating the actual host and trusted IPC", async () => {
    const occupied = await listenHandler((_req, res) => res.end("OTHER PROGRAM"));
    const clientDir = makeClientFixture();
    const hostRef = { value: `127.0.0.1:${occupied.port}` };
    const server = http.createServer(createLoopbackHandler({ host: () => hostRef.value, clientDir, localHome: true }));
    try {
      const port = await loopback.listenLoopback(server, occupied.port);
      expect(port).not.toBe(occupied.port);
      hostRef.value = `127.0.0.1:${port}`;
      const response = await fetch(`http://${hostRef.value}/`);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain("TOP MONITOR");
      expect(await (await fetch(`http://127.0.0.1:${occupied.port}/`)).text()).toBe("OTHER PROGRAM");
      const wrongHostStatus = await new Promise<number | undefined>((resolve, reject) => {
        const request = http.get(`http://${hostRef.value}/`, { headers: { host: `127.0.0.1:${occupied.port}` } }, (response) => {
          response.resume();
          resolve(response.statusCode);
        });
        request.on("error", reject);
      });
      expect(wrongHostStatus).toBe(403);
      const source = fs.readFileSync("electron/main.cjs", "utf8");
      const start = source.indexOf("function isTrustedLaunchUrl");
      const end = source.indexOf("\nipcMain", start);
      const { runInNewContext } = await import("node:vm");
      const trusted = runInNewContext(`${source.slice(start, end)}; isTrustedLaunchUrl`, { URL, PORT: port }) as (url: string) => boolean;
      expect(trusted(`http://${hostRef.value}/`)).toBe(true);
      expect(trusted(`http://127.0.0.1:${occupied.port}/`)).toBe(false);
      expect(trusted(`http://localhost:${port}/`)).toBe(false);
    } finally { server.close(); occupied.server.close(); }
  });
});

it("does not disguise unrelated bind failures as a port conflict", async () => {
  const { EventEmitter } = await import("node:events");
  const fake = new EventEmitter() as InstanceType<typeof EventEmitter> & { listen: (port: number) => void };
  const ports: number[] = [];
  fake.listen = (port) => {
    ports.push(port);
    queueMicrotask(() => fake.emit("error", Object.assign(new Error("Access denied"), { code: "EACCES" })));
  };
  await expect(loopback.listenLoopback(fake, 25359)).rejects.toMatchObject({ code: "EACCES" });
  expect(ports).toEqual([25359]);
});


it("opens local support links in the system browser on the public host, preserving thread and search", async () => {
  const { runInNewContext } = await import("node:vm");
  let click: ((event: unknown) => void) | undefined;
  const calls: unknown[][] = [];
  runInNewContext(fs.readFileSync("electron/preload.cjs", "utf8"), {
    require: () => ({
      contextBridge: { exposeInMainWorld: () => {} },
      ipcRenderer: { invoke: (...args: unknown[]) => { calls.push(args); return Promise.resolve(); } },
    }),
    document: { addEventListener: (_name: string, handler: (event: unknown) => void) => { click = handler; } },
    window: { location: { origin: "http://127.0.0.1:25359" } }, URL,
    process: { platform: "win32" },
  });
  let prevented = false;
  click?.({ target: { closest: () => ({ href: "http://127.0.0.1:25359/support/thread-id?lang=it" }) },
    preventDefault: () => { prevented = true; }, stopImmediatePropagation: () => {} });
  expect(prevented).toBe(true);
  expect(calls).toEqual([["xc:open-external", "https://top-monitor.lovable.app/support/thread-id?lang=it"]]);
});
