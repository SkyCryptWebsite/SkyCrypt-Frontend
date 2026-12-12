import { dev, version } from "$app/env";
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

export const handleError: HandleClientError = ({ kind, error, event }) => {
  if (kind !== "unknown") return;
  log.error({ action: "client.unhandled_error", path: event.url.pathname, error });
};

// Tabs opened before a deploy ask for chunks it removed. Reload once per release, so a broken build can't loop.
window.addEventListener("vite:preloadError", (e) => {
  try {
    if (sessionStorage.getItem("preload-reload") === version) return;
    sessionStorage.setItem("preload-reload", version);
  } catch {
    return;
  }
  e.preventDefault();
  location.reload();
});

window.addEventListener("unhandledrejection", (e) => {
  log.error({ action: "client.unhandled_rejection", path: location.pathname, error: e.reason });
});

window.addEventListener("error", (e) => {
  // Cross-origin script failures (extensions, third-party scripts) carry no usable info.
  if (!e.filename || e.message === "Script error.") return;
  // Harmless: the browser retries the notifications next frame. Some Edge tabs fire it every frame.
  if (e.message.startsWith("ResizeObserver loop")) return;
  log.error({ action: "client.window_error", path: location.pathname, message: e.message, file: e.filename });
});
