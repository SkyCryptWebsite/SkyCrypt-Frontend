import { chromium } from "playwright";

const DEFAULT_PATHS = [
  "/",
  "/stats/tiltedhoney",
  "/stats/tiltedhoney/Kiwi/card",
  "/about",
  "/api-policy",
  "/newsroom",
  "/leaderboards",
  "/leaderboards/networth"
];

const [base = "http://localhost:5173", ...args] = process.argv.slice(2);
const paths = args.length > 0 ? args : DEFAULT_PATHS;
const origin = new URL(base).origin;

const browser = await chromium.launch();
const context = await browser.newContext();

let failures = 0;

async function checkPage(path) {
  const url = new URL(path, origin).href;
  const page = await context.newPage();
  const problems = [];
  const pending = new Set();
  let lastActivity = Date.now();
  const settle = (request) => {
    if (pending.delete(request)) lastActivity = Date.now();
  };

  page.on("request", (request) => {
    pending.add(request);
    lastActivity = Date.now();
  });
  page.on("requestfinished", settle);

  page.on("console", (message) => {
    const text = message.text().split("\n")[0];
    // The media host refuses its images to localhost, so another host's failed load is not a problem with the page.
    if (text.startsWith("Failed to load resource") && !message.location().url.startsWith(origin)) return;
    if (message.type() === "error") problems.push(`console: ${text}`);
  });
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  page.on("requestfailed", (request) => {
    settle(request);
    if (request.url().startsWith(origin)) {
      problems.push(`request failed: ${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on("response", (response) => {
    // Live queries keep their event stream open, so Playwright's "networkidle" never fires.
    if (response.headers()["content-type"]?.startsWith("text/event-stream")) settle(response.request());
    if (response.url().startsWith(origin) && response.status() >= 400) {
      problems.push(`${response.status()}: ${response.url()}`);
    }
  });

  try {
    const response = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    if (!response?.ok()) problems.push(`document ${response?.status() ?? "no response"}`);
    const deadline = Date.now() + 10_000;
    while ((pending.size > 0 || Date.now() - lastActivity < 500) && Date.now() < deadline) {
      await page.waitForTimeout(50);
    }
  } catch (error) {
    problems.push(`navigation: ${error.message.split("\n")[0]}`);
  }

  if (problems.length > 0) failures++;
  console.info(`${problems.length === 0 ? "ok  " : "FAIL"} ${url}`);
  for (const problem of [...new Set(problems)]) console.info(`     ${problem}`);
  await page.close();
}

const queue = [...paths];
async function worker() {
  while (queue.length > 0) await checkPage(queue.shift());
}
await Promise.all([worker(), worker(), worker()]);

await browser.close();
process.exit(failures > 0 ? 1 : 0);
