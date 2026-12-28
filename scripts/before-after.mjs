// See "Before and after screenshots" in docs/agents/ui.md.
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import postgres from "postgres";
import { addSessionCookie, DATABASE_URL, local } from "../e2e/session.ts";
import { watchRequests } from "./settled.js";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ref: { type: "string", default: "HEAD" },
    after: { type: "string", default: "http://localhost:5173" },
    steps: { type: "string" },
    as: { type: "string" },
    light: { type: "boolean", default: false }
  }
});
const paths = positionals.length > 0 ? positionals : ["/"];
const steps = values.steps ? (await import(pathToFileURL(resolve(values.steps)).href)).default : async () => {};
if (values.as && !local) throw new Error("--as writes a test user, so it needs a local DATABASE_URL.");
await fetch(values.after).catch(() => {
  throw new Error(`Nothing runs on ${values.after}. Start \`pnpm dev\` in this checkout first.`);
});

const copy = realpathSync(mkdtempSync(join(tmpdir(), "skycrypt-before-")));
const out = resolve(".before-after", new Date().toISOString().slice(0, 19).replaceAll(":", "-"));
const user = `before-after-${randomUUID()}`;
const token = randomUUID();
const sql = values.as && postgres(DATABASE_URL, { max: 1 });
let server;
let browser;

async function startBefore() {
  execFileSync("tar", ["-x", "-C", copy], {
    input: execFileSync("git", ["archive", values.ref], { maxBuffer: 2 ** 30 })
  });
  copyFileSync(".env", join(copy, ".env"));
  execFileSync("pnpm", ["install", "--frozen-lockfile", "--prefer-offline", "--ignore-scripts"], { cwd: copy });

  const probe = createServer().listen(0);
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  const url = `http://localhost:${port}`;
  server = spawn("node_modules/.bin/vite", ["dev", "--port", String(port), "--strictPort"], {
    cwd: copy,
    env: {
      ...process.env,
      ORIGIN: url,
      // The header shows this, and only pnpm sets it.
      npm_package_version: JSON.parse(readFileSync(join(copy, "package.json"), "utf8")).version
    },
    stdio: "ignore"
  });
  for (let attempt = 0; attempt < 120; attempt++) {
    if (await fetch(url).catch(() => null)) return url;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`The dev server of ${values.ref} didn't start within a minute.`);
}

async function shoot(base, path, { width, theme }) {
  const phone = width < 768;
  const context = await browser.newContext({
    baseURL: base,
    viewport: { width, height: phone ? 844 : 900 },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce"
  });
  await context.addInitScript((mode) => localStorage.setItem("mode-watcher-mode", mode), theme);
  if (values.as) await addSessionCookie(context, base, token);
  const page = await context.newPage();
  const settled = watchRequests(page);
  await page.goto(path);
  await settled();
  await steps(page, { path, width, theme });
  await settled();
  const image = await page.screenshot({
    animations: "disabled",
    style: "devframes-dock-embedded { display: none !important }"
  });
  await context.close();
  return image;
}

async function cleanUp() {
  await browser?.close();
  if (sql) {
    await sql`delete from "user" where id = ${user}`;
    await sql.end();
  }
  if (server?.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
  rmSync(copy, { recursive: true, force: true });
}
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => cleanUp().finally(() => process.exit(1)));

try {
  const before = await startBefore();
  if (sql) {
    await sql`insert into "user" (id, name, email, role)
      values (${user}, 'Before After', ${`${user}@example.invalid`}, ${values.as})`;
    await sql`insert into session (id, token, user_id, expires_at, updated_at)
      values (${randomUUID()}, ${token}, ${user}, now() + interval '1 hour', now())`;
  }
  // The consent popup covers the page.
  const args = ["--host-resolver-rules=MAP *.nitropay.com ~NOTFOUND"];
  // Headless Chromium draws in software by default, and that blurs differently.
  if (process.platform === "darwin") args.push("--use-angle=metal");
  browser = await chromium.launch({ args });
  // A new dev server reloads pages while it finds their dependencies.
  await Promise.all(paths.map((path) => shoot(before, path, { width: 1440, theme: "dark" }).catch(() => {})));

  mkdirSync(out, { recursive: true });
  const queue = paths.flatMap((path) =>
    (values.light ? ["dark", "light"] : ["dark"]).flatMap((theme) =>
      [1440, 390].map((width) => ({ path, theme, width }))
    )
  );
  async function worker() {
    while (queue.length > 0) {
      const view = queue.shift();
      const name = `${view.path} ${view.width} ${view.theme}`.replace(/[^\w.]+/g, "-").replace(/^-/, "");
      const images = await Promise.all([before, values.after].map((base) => shoot(base, view.path, view)));
      const changed = !images[0].equals(images[1]);
      console.info(`${changed ? "changed" : "same   "}  ${name}`);
      if (!changed) continue;
      writeFileSync(join(out, `${name}-before.png`), images[0]);
      writeFileSync(join(out, `${name}-after.png`), images[1]);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.info(`The changed ones are in ${out}, as <name>-before.png and <name>-after.png.`);
} finally {
  await cleanUp();
}
