import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";

const script = fileURLToPath(new URL("./check-pages.mjs", import.meta.url));

const server = createServer((request, response) => {
  if (request.url === "/stream") {
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.write("data: 1\n\n");
  } else if (request.url === "/slow-error") {
    setTimeout(() => response.writeHead(500).end(), 1500);
  } else {
    const target = request.url === "/broken" ? "/slow-error" : "/stream";
    response.writeHead(200, { "content-type": "text/html" });
    response.end(`<link rel="icon" href="data:,"><script>fetch("${target}")</script>`);
  }
});

beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

function check(path) {
  const base = `http://127.0.0.1:${server.address().port}`;
  return new Promise((resolve) => {
    execFile(process.execPath, [script, base, path], (error, stdout) => resolve({ code: error?.code ?? 0, stdout }));
  });
}

it("doesn't wait for open event streams", async () => {
  const start = Date.now();
  expect((await check("/live")).code).toBe(0);
  expect(Date.now() - start).toBeLessThan(9_000);
}, 20_000);

it("waits for slow requests and reports their errors", async () => {
  const { code, stdout } = await check("/broken");
  expect(code).toBe(1);
  expect(stdout).toContain("500: ");
}, 20_000);
