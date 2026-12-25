import { z } from "zod/v4-mini";
import { paletteNames } from "./presets";

const cssColorSchema = z.string().check(
  z.refine((value) => {
    if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
      return (
        /^(oklch|hsl|rgb|color|lab|lch)\(/.test(value) || /^#[\da-f]{3,8}$/i.test(value) || /^[a-z]+$/i.test(value)
      );
    }

    return CSS.supports("color", value);
  }, "Must be a valid CSS color")
);

const cssLengthSchema = z.string().check(
  z.refine((value) => {
    if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
      return /^-?[\d.]+(px|rem|em|ch|vw|vh|vmin|vmax|%)$/.test(value) || value === "0";
    }

    return CSS.supports("border-radius", value);
  }, "Must be a valid CSS length")
);

const httpsUrlSchema = z
  .url()
  .check(z.refine((url) => url.startsWith("https://"), { message: "URL must use HTTPS protocol" }));

const minecraftOverrideKeySchema = z.enum([
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "a",
  "b",
  "c",
  "d",
  "e",
  "f"
]);
const minecraftOverridesSchema = z.record(z.string(), cssColorSchema).check(
  z.refine((data) => Object.keys(data).every((key) => minecraftOverrideKeySchema.safeParse(key).success), {
    message: "Override keys must be single hex characters (0-9, a-f)"
  })
);
const themeIdSchema = z
  .string()
  .check(
    z.minLength(1, "Theme ID is required"),
    z.maxLength(64, "Theme ID must be 64 characters or fewer"),
    z.regex(
      /^[a-z0-9][a-z0-9_-]*$/,
      "Theme ID must start with a lowercase letter or number and contain only lowercase letters, numbers, underscores, and dashes"
    )
  );

export const shadcnThemeVarsSchema = z.object({
  radius: z.optional(cssLengthSchema),
  background: z.optional(cssColorSchema),
  foreground: z.optional(cssColorSchema),
  card: z.optional(cssColorSchema),
  cardForeground: z.optional(cssColorSchema),
  popover: z.optional(cssColorSchema),
  popoverForeground: z.optional(cssColorSchema),
  primary: z.optional(cssColorSchema),
  primaryForeground: z.optional(cssColorSchema),
  secondary: z.optional(cssColorSchema),
  secondaryForeground: z.optional(cssColorSchema),
  muted: z.optional(cssColorSchema),
  mutedForeground: z.optional(cssColorSchema),
  accent: z.optional(cssColorSchema),
  accentForeground: z.optional(cssColorSchema),
  accent2: z.optional(cssColorSchema),
  accent3: z.optional(cssColorSchema),
  accent4: z.optional(cssColorSchema),
  destructive: z.optional(cssColorSchema),
  border: z.optional(cssColorSchema),
  input: z.optional(cssColorSchema),
  ring: z.optional(cssColorSchema),
  chart1: z.optional(cssColorSchema),
  chart2: z.optional(cssColorSchema),
  chart3: z.optional(cssColorSchema),
  chart4: z.optional(cssColorSchema),
  chart5: z.optional(cssColorSchema),
  sidebar: z.optional(cssColorSchema),
  sidebarForeground: z.optional(cssColorSchema),
  sidebarPrimary: z.optional(cssColorSchema),
  sidebarPrimaryForeground: z.optional(cssColorSchema),
  sidebarAccent: z.optional(cssColorSchema),
  sidebarAccentForeground: z.optional(cssColorSchema),
  sidebarBorder: z.optional(cssColorSchema),
  sidebarRing: z.optional(cssColorSchema)
});

export const skyCryptThemeExtrasSchema = z.object({
  minecraft: z.optional(
    z.object({
      palette: z.enum(paletteNames),
      overrides: z.optional(minecraftOverridesSchema)
    })
  ),
  pageBackground: z.optional(z.object({ url: httpsUrlSchema })),
  enchantedGlint: z.optional(httpsUrlSchema)
});

const metadataSchema = z.object({
  id: themeIdSchema,
  name: z.string().check(z.minLength(1, "Theme name is required")),
  author: z.string().check(z.minLength(1, "Author is required")),
  createdAt: z.int().check(z.positive()),
  updatedAt: z.int().check(z.positive()),
  version: z._default(z.int().check(z.positive()), 1)
});

export const themeModeNameSchema = z.enum(["dark", "light"]);

export const legacyThemeV4Schema = z.strictObject({
  schema: z.literal(4),
  mode: themeModeNameSchema,
  cssVars: z._default(shadcnThemeVarsSchema, {}),
  extras: z.optional(skyCryptThemeExtrasSchema),
  metadata: metadataSchema
});

export const partialThemeV4Schema = z.strictObject({
  schema: z.optional(z.literal(4)),
  mode: z.optional(themeModeNameSchema),
  cssVars: z.optional(shadcnThemeVarsSchema),
  extras: z.optional(skyCryptThemeExtrasSchema),
  metadata: z.optional(z.partial(metadataSchema))
});

export const themeModeDefinitionSchema = z.strictObject({
  cssVars: z._default(shadcnThemeVarsSchema, {}),
  extras: z.optional(skyCryptThemeExtrasSchema)
});

export const themeV5Schema = z.strictObject({
  schema: z.literal(5),
  modes: z.strictObject({
    dark: themeModeDefinitionSchema,
    light: themeModeDefinitionSchema
  }),
  metadata: metadataSchema
});

const partialThemeModeDefinitionSchema = z.strictObject({
  cssVars: z.optional(shadcnThemeVarsSchema),
  extras: z.optional(skyCryptThemeExtrasSchema)
});

export const partialThemeV5Schema = z.strictObject({
  schema: z.optional(z.literal(5)),
  modes: z.optional(
    z.strictObject({
      dark: z.optional(partialThemeModeDefinitionSchema),
      light: z.optional(partialThemeModeDefinitionSchema)
    })
  ),
  metadata: z.optional(z.partial(metadataSchema))
});

export function migrateThemeV4ToV5(theme: ThemeV4): ThemeV5 {
  return {
    schema: 5,
    modes: {
      dark: {
        cssVars: theme.mode === "dark" ? { ...theme.cssVars } : {},
        extras: theme.mode === "dark" ? theme.extras : undefined
      },
      light: {
        cssVars: theme.mode === "light" ? { ...theme.cssVars } : {},
        extras: theme.mode === "light" ? theme.extras : undefined
      }
    },
    metadata: {
      ...theme.metadata
    }
  };
}

export function migratePartialThemeV4ToV5(theme: PartialThemeV4): PartialThemeV5 {
  const mode = theme.mode ?? "dark";

  return {
    schema: 5,
    modes: {
      dark: mode === "dark" ? { cssVars: theme.cssVars, extras: theme.extras } : undefined,
      light: mode === "light" ? { cssVars: theme.cssVars, extras: theme.extras } : undefined
    },
    metadata: theme.metadata
  };
}

export type ThemeModeName = z.infer<typeof themeModeNameSchema>;
export type ThemeModeDefinition = z.infer<typeof themeModeDefinitionSchema>;
export type ThemeV4 = z.infer<typeof legacyThemeV4Schema>;
export type PartialThemeV4 = z.infer<typeof partialThemeV4Schema>;
export type ThemeV5 = z.infer<typeof themeV5Schema>;
export type PartialThemeV5 = z.infer<typeof partialThemeV5Schema>;
export type ShadcnThemeVars = z.infer<typeof shadcnThemeVarsSchema>;
export type ShadcnThemeVarKey = keyof ShadcnThemeVars;
export type SkyCryptThemeExtras = z.infer<typeof skyCryptThemeExtrasSchema>;
