import { SHADCN_CSS_VAR_MAP } from "./css-vars";
import { DEFAULT_THEME } from "./defaults";
import { getPaletteColors } from "./presets";
import { themeV5Schema } from "./schema";
import type { PartialThemeV5, ShadcnThemeVarKey, ThemeModeDefinition, ThemeModeName, ThemeV5 } from "./schema";

export const RUNTIME_THEMES_STYLE_ID = "skycrypt-runtime-themes";
export const PREVIEW_THEME_ID = "__skycrypt-preview";

const FIRST_PARTY_IMAGE_HOSTS = new Set(["sky.shiiyu.moe", "cupcake.shiiyu.moe"]);
let runtimeRules: string[] = [];
let previewRule = "";
type PartialThemeModeDefinition = NonNullable<NonNullable<PartialThemeV5["modes"]>[ThemeModeName]>;

function mergeModeWithDefaults(partial: PartialThemeModeDefinition | undefined): ThemeModeDefinition {
  return {
    cssVars: partial?.cssVars ?? {},
    extras: partial?.extras
  };
}

export function mergeThemeWithDefaults(partial: PartialThemeV5): ThemeV5 {
  return {
    schema: 5,
    modes: {
      dark: mergeModeWithDefaults(partial.modes?.dark),
      light: mergeModeWithDefaults(partial.modes?.light)
    },
    metadata: {
      ...DEFAULT_THEME.metadata,
      ...partial.metadata
    }
  };
}

function cssUrl(src: string): string {
  return `url(${JSON.stringify(src)})`;
}

function themeImageUrl(url: string): string {
  const targetUrl = new URL(url);

  if (FIRST_PARTY_IMAGE_HOSTS.has(targetUrl.hostname)) {
    // Older themes can point at cupcake.shiiyu.moe, which now only redirects and isn't allowed by the CSP.
    targetUrl.hostname = "sky.shiiyu.moe";
    return cssUrl(targetUrl.href);
  }

  return cssUrl(`/api/image-proxy?url=${encodeURIComponent(url)}`);
}

function getRuntimeStyleElement(): HTMLStyleElement {
  const existing = document.getElementById(RUNTIME_THEMES_STYLE_ID);
  if (existing instanceof HTMLStyleElement) return existing;

  const style = document.createElement("style");
  style.id = RUNTIME_THEMES_STYLE_ID;
  document.head.append(style);
  return style;
}

function updateRuntimeStyleElement(): void {
  getRuntimeStyleElement().textContent = [...runtimeRules, previewRule].join("\n\n");
}

function modeToCssRule(themeId: string, modeName: ThemeModeName, modeDefinition: ThemeModeDefinition): string {
  const declarations: string[] = [];

  for (const [key, cssVar] of Object.entries(SHADCN_CSS_VAR_MAP)) {
    const value = modeDefinition.cssVars[key as ShadcnThemeVarKey];
    if (value) declarations.push(`  ${cssVar}: ${value};`);
  }

  const minecraft = modeDefinition.extras?.minecraft;
  if (minecraft) {
    const colors = getPaletteColors(minecraft.palette, minecraft.overrides);
    for (const [code, color] of Object.entries(colors)) {
      declarations.push(`  --${code}: ${color};`);
    }
  }

  if (modeDefinition.extras?.pageBackground?.url) {
    declarations.push(`  --bg-url: ${themeImageUrl(modeDefinition.extras.pageBackground.url)};`);
  }

  if (modeDefinition.extras?.enchantedGlint) {
    declarations.push(`  --enchanted-glint: ${themeImageUrl(modeDefinition.extras.enchantedGlint)};`);
  }

  return [`:root[data-theme="${themeId}"].${modeName} {`, ...declarations, "}"].join("\n");
}

export class ThemeEngine {
  static syncRuntimeThemes(themes: ThemeV5[]): void {
    runtimeRules = themes
      .filter((theme) => theme.metadata.id !== DEFAULT_THEME.metadata.id)
      .map((theme) => ThemeEngine.themeToCssRule(theme));
    updateRuntimeStyleElement();
  }

  static previewTheme(theme: ThemeV5): void {
    previewRule = ThemeEngine.themeToCssRule(theme, PREVIEW_THEME_ID);
    updateRuntimeStyleElement();
  }

  static clearPreview(): void {
    previewRule = "";
    updateRuntimeStyleElement();
  }

  static themeToCssRule(theme: ThemeV5, idOverride?: string): string {
    const result = themeV5Schema.safeParse(theme);
    if (!result.success) {
      throw new Error(`Cannot generate CSS for invalid theme: ${result.error.issues[0]?.message ?? "invalid theme"}`);
    }

    const { modes, metadata } = result.data;
    const id = idOverride ?? metadata.id;

    return [modeToCssRule(id, "dark", modes.dark), modeToCssRule(id, "light", modes.light)].join("\n\n");
  }
}
