import { createContext } from "svelte";

/** The open page's title, which only the page itself knows for detail pages. */
const [getBreadcrumb, setBreadcrumb] = createContext<{ title: string }>();
export { getBreadcrumb };

export function initBreadcrumb() {
  const breadcrumb = $state({ title: "" });
  return setBreadcrumb(breadcrumb);
}
