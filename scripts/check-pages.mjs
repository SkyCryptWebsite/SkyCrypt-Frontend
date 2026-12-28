import { chromium } from "playwright";
import { watchRequests } from "./settled.js";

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
const contexts = [
  await browser.newContext({ viewport: { width: 1280, height: 720 } }),
  await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
];

let failures = 0;

// The body clips what sticks out, so the page's own scroll width never shows it.
function findTooWide(width) {
  const sticksOut = (element) => element.getBoundingClientRect().right > width + 1;
  const found = [];
  const walk = (parent) => {
    for (const element of parent.children) {
      // The toast list is an empty box that is wider than its toasts.
      if (sticksOut(element) && !element.matches("[data-sonner-toaster]")) found.push(element);
      else if (getComputedStyle(element).overflowX === "visible") walk(element);
    }
  };
  walk(document.body);
  return found.slice(0, 5).map((element) => {
    const name = element.tagName.toLowerCase() + (element.id && `#${element.id}`);
    const text = element.textContent.trim().replace(/\s+/g, " ").slice(0, 40);
    return `${name} "${text}" ends at ${Math.round(element.getBoundingClientRect().right)}px`;
  });
}

async function checkPage({ path, context }) {
  const url = new URL(path, origin).href;
  const page = await context.newPage();
  const { width } = page.viewportSize();
  const problems = [];
  const settled = watchRequests(page);

  page.on("console", (message) => {
    const text = message.text().split("\n")[0];
    // The media host refuses its images to localhost, so another host's failed load is not a problem with the page.
    if (text.startsWith("Failed to load resource") && !message.location().url.startsWith(origin)) return;
    if (message.type() === "error") problems.push(`console: ${text}`);
  });
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  page.on("requestfailed", (request) => {
    if (request.url().startsWith(origin)) {
      problems.push(`request failed: ${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on("response", (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400) {
      problems.push(`${response.status()}: ${response.url()}`);
    }
  });

  try {
    const response = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
    if (!response?.ok()) problems.push(`document ${response?.status() ?? "no response"}`);
    await settled();
    // The browser shows a bare image, such as the stats card, in a page of its own.
    if (response?.headers()["content-type"]?.startsWith("text/html")) {
      for (const element of await page.evaluate(findTooWide, width)) problems.push(`wider than the screen: ${element}`);
    }
  } catch (error) {
    problems.push(`navigation: ${error.message.split("\n")[0]}`);
  }

  if (problems.length > 0) failures++;
  console.info(`${problems.length === 0 ? "ok  " : "FAIL"} ${url} (${width}px)`);
  for (const problem of [...new Set(problems)]) console.info(`     ${problem}`);
  await page.close();
}

const queue = paths.flatMap((path) => contexts.map((context) => ({ path, context })));
async function worker() {
  while (queue.length > 0) await checkPage(queue.shift());
}
await Promise.all([worker(), worker(), worker()]);

await browser.close();
process.exit(failures > 0 ? 1 : 0);
