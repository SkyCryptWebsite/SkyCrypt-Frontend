import { dev, version } from "$app/env";
import { navigating } from "$app/state";
import type { HandleClientError } from "@sveltejs/kit/hooks";
import { initLog, log, setIdentity } from "evlog/client";

// Warnings and errors go to /api/client-logs, which forwards them to the same drains as server logs.
initLog({
  service: "skycrypt-web",
  minLevel: dev ? "debug" : "warn",
  transport: { enabled: !dev, endpoint: "/api/client-logs" }
});
// An open tab can run an older release than the server it reports to.
setIdentity({ version: __NPM_PACKAGE_VERSION__, release: version });

// evlog's transport ignores the server's 429, so a tab with an error firing every frame posts forever.
// Report each distinct error once per page load, and at most 50, to bound what one tab can send.
const reported = new Set<string>();
function firstReport(key: string) {
  if (reported.has(key) || reported.size >= 50) return false;
  reported.add(key);
  return true;
}

export const handleError: HandleClientError = ({ kind, error, event }) => {
  if (kind !== "unknown") return;
  if (!firstReport(`handle:${event.url.pathname}:${error instanceof Error ? error.message : String(error)}`)) return;
  log.error({ action: "client.unhandled_error", path: event.url.pathname, error });
};

// Tabs opened before a deploy ask for chunks it removed. Reload once per release, so a broken build can't loop.
window.addEventListener("vite:preloadError", (e) => {
  // Hovering a link preloads its page, and a reload then could lose a typed comment. Safari doesn't name the file.
  if (!navigating.to && (e.payload.message.includes("/nodes/") || document.querySelector("a:hover"))) return;
  try {
    if (sessionStorage.getItem("preload-reload") === version) return;
    sessionStorage.setItem("preload-reload", version);
  } catch {
    return;
  }
  e.preventDefault();
  if (navigating.to) location.href = navigating.to.url.href;
  else location.reload();
});

window.addEventListener("unhandledrejection", (e) => {
  if (!firstReport(`rejection:${e.reason instanceof Error ? e.reason.message : String(e.reason)}`)) return;
  log.error({ action: "client.unhandled_rejection", path: location.pathname, error: e.reason });
});

window.addEventListener("error", (e) => {
  // Cross-origin script failures (extensions, third-party scripts) carry no usable info.
  if (!e.filename || e.message === "Script error.") return;
  // Harmless: the browser retries the notifications next frame. Some Edge tabs fire it every frame.
  if (e.message.startsWith("ResizeObserver loop")) return;
  if (!firstReport(`window:${e.message}:${e.filename}`)) return;
  log.error({ action: "client.window_error", path: location.pathname, message: e.message, file: e.filename });
});
