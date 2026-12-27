import { error } from "@sveltejs/kit";

/** Path params reach this unescaped: `..`, `?`, `#` or `\` would open other backend routes with our token. */
export function toBackendPath(path: string): string {
  const segments = path.split("/").slice(1);
  if (!path.startsWith("/") || segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    error(400, "Invalid player or profile");
  }
  return `/${segments.map(encodeURIComponent).join("/")}`;
}
