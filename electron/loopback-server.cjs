const fs = require("node:fs");
const path = require("node:path");
const { Readable, pipeline } = require("node:stream");
const { pathToFileURL } = require("node:url");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".cjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
};

function getMimeType(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

function createStartupLogger(getLogPath) {
  let initialized = false;
  const write = (level, message, error) => {
    try {
      const logFile = getLogPath();
      fs.mkdirSync(path.dirname(logFile), { recursive: true });
      if (!initialized) {
        initialized = true;
        try {
          if (fs.existsSync(logFile) && fs.statSync(logFile).size > 262144) {
            fs.truncateSync(logFile, 0);
          }
        } catch {
          // ignore rotation errors
        }
      }
      const detail = error ? `\n${error instanceof Error ? error.stack || error.message : String(error)}` : "";
      fs.appendFileSync(logFile, `[${new Date().toISOString()}] [${level}] ${message}${detail}\n`, "utf8");
    } catch {
      // never crash because of logging
    }
  };
  return {
    info: (msg) => write("INFO", msg),
    warn: (msg, err) => write("WARN", msg, err),
    error: (msg, err) => write("ERROR", msg, err),
  };
}

function serveStaticFile(filePath, rangeHeader, res) {
  const { size } = fs.statSync(filePath);
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader || "") || [];
  const start = from ? Number(from) : Math.max(size - Number(to || size), 0);
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  const partial = Boolean(from || to) && start <= end && start < size;
  const headers = {
    "content-type": getMimeType(filePath),
    "accept-ranges": "bytes",
    "content-length": String(partial ? end - start + 1 : size),
    "cache-control": "no-cache",
  };
  if (partial) headers["content-range"] = `bytes ${start}-${end}/${size}`;
  res.writeHead(partial ? 206 : 200, headers);
  const stream = fs.createReadStream(filePath, partial ? { start, end } : undefined);
  pipeline(stream, res, () => {});
}

function findClientEntryAssets(clientDir) {
  const assetsDir = path.join(clientDir, "assets");
  if (!fs.existsSync(assetsDir)) return { entryScript: null, styles: [] };
  const files = fs.readdirSync(assetsDir);
  const styles = files
    .filter((f) => f.endsWith(".css"))
    .sort((a, b) => (a.startsWith("styles-") ? -1 : b.startsWith("styles-") ? 1 : a.localeCompare(b)))
    .map((f) => `/assets/${f}`);
  const mainJs = files.find((f) => /^main-.*\.js$/.test(f)) || files.find((f) => /^index-.*\.js$/.test(f)) || null;
  return { entryScript: mainJs ? `/assets/${mainJs}` : null, styles };
}

function buildClientFallbackHtml(clientDir) {
  const prerendered = path.join(clientDir, "index.html");
  if (fs.existsSync(prerendered) && fs.statSync(prerendered).isFile()) {
    return fs.readFileSync(prerendered, "utf8");
  }
  const { entryScript, styles } = findClientEntryAssets(clientDir);
  if (!entryScript) return null;
  const styleTags = styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n    ");
  return `<!doctype html>
<html lang="it" class="dark">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>TOP MONITOR</title>
    ${styleTags}
  </head>
  <body style="margin:0;background:#12151e;color:#f8fafc;">
    <script type="module" src="${entryScript}"></script>
  </body>
</html>`;
}

function isDocumentRequest(req, url) {
  if (req.method !== "GET") return false;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/assets/")) return false;
  const dest = String(req.headers["sec-fetch-dest"] || "");
  const accept = String(req.headers["accept"] || "");
  return dest === "document" || accept.includes("text/html") || url.pathname === "/";
}

// Bind only to loopback. Keep the preferred origin when available; otherwise
// let the OS atomically reserve a free port, never navigate to its occupant.
async function listenLoopback(server, preferredPort, logger) {
  const bind = (port) => new Promise((resolve, reject) => {
    const failed = (error) => { server.removeListener("listening", listening); reject(error); };
    const listening = () => {
      server.removeListener("error", failed);
      resolve(server.address().port);
    };
    server.once("error", failed);
    server.once("listening", listening);
    server.listen(port, "127.0.0.1");
  });
  try {
    return await bind(preferredPort);
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    logger?.warn(`Preferred loopback port ${preferredPort} occupied; reserving a free port`);
    return await bind(0);
  }
}

function createLoopbackHandler({ host, clientDir, serverEntry, logger, loadServer, localHome = false }) {
  const resolvedClient = path.resolve(clientDir);
  let cachedServer = null;
  const getServer = async () => {
    if (cachedServer) return cachedServer;
    if (loadServer) {
      cachedServer = await loadServer();
      return cachedServer;
    }
    cachedServer = (await import(pathToFileURL(serverEntry).href)).default;
    return cachedServer;
  };

  return async (req, res) => {
    const currentHost = typeof host === "function" ? host() : host;
    const site = req.headers["sec-fetch-site"];
    const navigation = req.method === "GET" && req.headers["sec-fetch-mode"] === "navigate" && req.headers["sec-fetch-dest"] === "document";
    if (req.headers.host !== currentHost || (site && site !== "same-origin" && site !== "none" && !navigation)) {
      res.writeHead(403).end();
      return;
    }

    const url = new URL(req.url || "/", `http://${currentHost}`);
    if (url.pathname === "/support" || url.pathname.startsWith("/support/")) {
      res.writeHead(302, { location: `https://monitor.apprentice.technology${url.pathname}${url.search}` }).end();
      return;
    }

    // The desktop home is build-time HTML on the SAME loopback origin. Never
    // invoke runtime SSR for it: platform-specific server failures cannot block it.
    if (localHome && req.method === "GET" && url.pathname === "/") {
      const html = buildClientFallbackHtml(resolvedClient);
      res.writeHead(html ? 200 : 503, {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-topmonitor-fallback": "local-home",
      });
      res.end(html || '<!doctype html><html lang="it"><meta charset="utf-8"><title>Ripristino TOP MONITOR</title><body><h1>Impossibile avviare TOP MONITOR</h1><p>I file locali non sono disponibili. Estrai di nuovo il pacchetto completo.</p><a href="/">Riprova</a></body></html>');
      return;
    }

    let decodedPath = url.pathname;
    try {
      decodedPath = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400).end("Bad Request");
      return;
    }

    const relPath = decodedPath.replace(/^\/+/, "");
    const candidate = path.resolve(resolvedClient, relPath);
    if (relPath && candidate.startsWith(resolvedClient + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      serveStaticFile(candidate, req.headers.range, res);
      return;
    }

    if (!serverEntry && !loadServer) {
      const indexFile = path.join(resolvedClient, "index.html");
      if (fs.existsSync(indexFile)) {
        serveStaticFile(indexFile, req.headers.range, res);
        return;
      }
    }

    const sendClientFallback = (reason, err) => {
      logger?.error(`SSR fallback triggered for ${url.pathname}: ${reason}`, err);
      const fallbackHtml = buildClientFallbackHtml(resolvedClient);
      if (fallbackHtml) {
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-topmonitor-fallback": "client-csr",
        });
        res.end(fallbackHtml);
        return true;
      }
      return false;
    };

    try {
      const appServer = await getServer();
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers)) {
        if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : String(value));
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const request = new Request(url, { method: req.method, headers, body });
      const response = await appServer.fetch(request, {}, { waitUntil() {}, passThroughOnException() {} });

      if (response.status >= 500 && isDocumentRequest(req, url)) {
        if (sendClientFallback(`HTTP ${response.status}`)) return;
      }

      const responseHeaders = new Headers(response.headers);
      for (const name of ["content-encoding", "content-length", "transfer-encoding"]) responseHeaders.delete(name);
      const outHeaders = Object.fromEntries(responseHeaders);
      const cookies = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
      if (cookies.length) outHeaders["set-cookie"] = cookies;
      res.writeHead(response.status, outHeaders);
      if (response.body) pipeline(Readable.fromWeb(response.body), res, () => {});
      else res.end();
    } catch (error) {
      if (isDocumentRequest(req, url) && sendClientFallback("unhandled exception", error)) return;
      logger?.error(`Loopback request error for ${url.pathname}`, error);
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end(String(error));
    }
  };
}

module.exports = {
  getMimeType,
  createStartupLogger,
  serveStaticFile,
  findClientEntryAssets,
  buildClientFallbackHtml,
  createLoopbackHandler,
  listenLoopback,
};