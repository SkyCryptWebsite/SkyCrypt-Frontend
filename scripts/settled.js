/** Call before opening the page, or it misses the first requests. */
export function watchRequests(page) {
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
  page.on("requestfailed", settle);
  page.on("response", (response) => {
    // Live queries keep their event stream open, so Playwright's "networkidle" never fires.
    if (response.headers()["content-type"]?.startsWith("text/event-stream")) settle(response.request());
  });

  return async function settled() {
    const deadline = Date.now() + 10_000;
    while ((pending.size > 0 || Date.now() - lastActivity < 500) && Date.now() < deadline) {
      await page.waitForTimeout(50);
    }
  };
}
