import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";

const script = fileURLToPath(new URL("./check-pages.mjs", import.meta.url));

const LAYOUTS = {
  "/too-wide": '<p id="wide" style="width: 500px">Text</p>',
  "/scrolls": '<div style="overflow-x: auto"><p style="width: 500px">Text</p></div>',
  "/cropped": '<div style="overflow: hidden"><img alt="" style="width: 500px"></div>',
  "/phone-error": '<script>if (innerWidth < 500) console.error("phone only")</script>'
};

const server = createServer((request, response) => {
  if (request.url === "/stream") {
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.write("data: 1\n\n");
  } else if (request.url === "/slow-error") {
    setTimeout(() => response.writeHead(500).end(), 1500);
  } else if (request.url in LAYOUTS) {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(
      `<meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><body style="overflow-x: clip">${LAYOUTS[request.url]}`
    );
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

it("reports what is wider than a phone's screen, although the body hides it", async () => {
  const { code, stdout } = await check("/too-wide");
  expect(code).toBe(1);
  expect(stdout).toMatch(/^ok .*1280px/m);
  expect(stdout).toMatch(/^FAIL .*360px/m);
  expect(stdout).toContain("p#wide");
}, 20_000);

it.for(["/scrolls", "/cropped"])(
  "accepts wide content in a container that fits: %s",
  async (path) => {
    expect((await check(path)).code).toBe(0);
  },
  20_000
);

it("loads the page at phone width, so errors that only happen there count", async () => {
  const { code, stdout } = await check("/phone-error");
  expect(code).toBe(1);
  expect(stdout.match(/phone only/g)).toHaveLength(1);
}, 20_000);
