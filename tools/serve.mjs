// Tiny static server for dist/ (range requests for audio, correct MIME types).
//   node tools/serve.mjs [port]      → http://localhost:8800/
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", process.env.SERVE_DIR || "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".txt": "text/plain", ".otf": "font/otf" };

export function serve(port = 8800) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404, { "Content-Type": TYPES[".html"] });
      res.end(fs.existsSync(path.join(ROOT, "404.html")) ? fs.readFileSync(path.join(ROOT, "404.html")) : "Not found");
      return;
    }
    const size = fs.statSync(f).size, type = TYPES[path.extname(f)] || "application/octet-stream";
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
      fs.createReadStream(f, { start, end }).pipe(res);
      return;
    }
    // compress text like any real static host (GitHub Pages, Netlify) does
    if (/text|javascript|json|svg|manifest/.test(type) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      const body = zlib.gzipSync(fs.readFileSync(f));
      res.writeHead(200, { "Content-Type": type, "Content-Encoding": "gzip", "Content-Length": body.length, "Cache-Control": "no-cache", "Vary": "Accept-Encoding" });
      res.end(body);
      return;
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => server.listen(port, process.env.HOST || "127.0.0.1", () => ok(server)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = +process.argv[2] || 8800;
  serve(port).then(() => console.log(`Serving dist/ at http://localhost:${port}/`));
}
