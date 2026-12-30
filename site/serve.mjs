// Serves dist/ on this PC with the headers from _headers, so nothing has to be installed to look at it.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const dist = new URL("dist/", import.meta.url);
const port = Number(process.env.PORT ?? 4175);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".ico": "image/x-icon",
  ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2",
};
const everywhere = (await readFile(new URL("_headers", dist), "utf8")).split(/\n\s*\n/)[0];
const headers = Object.fromEntries([...everywhere.matchAll(/^ +([\w-]+): (.+)$/gm)].map(([, name, value]) => [name, value.trim()]));

createServer(async (request, response) => {
  // URL() resolves "..", so a path cannot leave dist/.
  const { pathname } = new URL(request.url, "http://localhost");
  const name = pathname === "/" ? "index.html" : pathname.slice(1);
  let status = 200;
  let type = types[extname(name)];
  let body = type && (await readFile(new URL(name, dist)).catch(() => null));
  if (!body) {
    [status, type, body] = [404, types[".html"], await readFile(new URL("404.html", dist))];
  }
  response.writeHead(status, { ...headers, "Content-Type": type }).end(body);
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));
