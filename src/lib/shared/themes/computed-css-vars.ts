import { SHADCN_CSS_VAR_MAP } from "./css-vars";
import type { ShadcnThemeVars, ThemeModeName } from "./schema";

/** What the default theme uses in a mode, which is what a theme gets for the colors it leaves out. */
export function readDefaultThemeCssVars(mode: ThemeModeName): ShadcnThemeVars {
  const root = document.documentElement;
  const { className } = root;
  const { theme } = root.dataset;

  try {
    delete root.dataset.theme;
    // The page itself only switches mode in the next frame.
    root.classList.toggle("dark", mode === "dark");
    root.classList.toggle("light", mode === "light");
    const style = getComputedStyle(root);
    return Object.fromEntries(
      Object.entries(SHADCN_CSS_VAR_MAP).flatMap(([key, cssVar]) => {
        const value = style.getPropertyValue(cssVar).trim();
        return value ? [[key, value]] : [];
      })
    );
  } finally {
    root.className = className;
    if (theme !== undefined) root.dataset.theme = theme;
  }
}
