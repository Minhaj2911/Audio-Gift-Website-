const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 8000);
const CONTENT_TYPES = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".m4a": "audio/mp4",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".webm": "audio/webm",
  ".webp": "image/webp",
};

function resolveRequestPath(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  } catch {
    return { error: 400, message: "Bad request" };
  }

  const relativePath = pathname.replace(/^\/+/, "") || "index.html";
  const filePath = path.resolve(ROOT, relativePath);
  const pathFromRoot = path.relative(ROOT, filePath);
  if (pathFromRoot === ".." || pathFromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(pathFromRoot)) {
    return { error: 403, message: "Forbidden" };
  }
  return { filePath };
}

function parseByteRange(rangeHeader, fileSize) {
  const match = rangeHeader?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;

  const hasStart = Boolean(match[1]);
  const suffixLength = hasStart ? 0 : Number(match[2]);
  const start = hasStart ? Number(match[1]) : Math.max(0, fileSize - suffixLength);
  const end = hasStart && match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
  if (start >= fileSize || end < start || (!hasStart && suffixLength === 0)) {
    return { invalid: true };
  }
  return { start, end };
}

function sendFile(request, response, filePath, stats) {
  const headers = {
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    "Content-Type": CONTENT_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
  };
  const range = parseByteRange(request.headers.range, stats.size);

  if (range?.invalid) {
    response.writeHead(416, { "Content-Range": `bytes */${stats.size}` }).end();
    return;
  }
  if (range) {
    headers["Content-Length"] = range.end - range.start + 1;
    headers["Content-Range"] = `bytes ${range.start}-${range.end}/${stats.size}`;
    response.writeHead(206, headers);
    fs.createReadStream(filePath, range).pipe(response);
    return;
  }

  headers["Content-Length"] = stats.size;
  response.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(response);
}

http.createServer((request, response) => {
  const resolved = resolveRequestPath(request.url);
  if (resolved.error) {
    response.writeHead(resolved.error).end(resolved.message);
    return;
  }

  fs.stat(resolved.filePath, (error, stats) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Not found");
      return;
    }
    if (!stats.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }
    sendFile(request, response, resolved.filePath, stats);
  });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Preview server ready at http://127.0.0.1:${PORT}/`);
});
