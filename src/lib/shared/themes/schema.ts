import { z } from "zod/v4-mini";
import { paletteNames } from "./presets";

// CSS.supports closes open comments and brackets itself, but in our stylesheet they would swallow the rules that follow.
function endsWithinDeclaration(value: string): boolean {
  return !/[;{}"'\\]|\/\*/.test(value) && value.split("(").length === value.split(")").length;
}

const cssValueSchema = z.string().check(z.refine(endsWithinDeclaration, "Must be a single CSS value"));

const cssColorSchema = cssValueSchema.check(
  z.refine((value) => CSS.supports("color", value), "Must be a valid CSS color")
);

const cssLengthSchema = cssValueSchema.check(
  z.refine((value) => CSS.supports("border-radius", value), "Must be a valid CSS length")
);

const httpsUrlSchema = z
  .url()
  .check(z.refine((url) => url.startsWith("https://"), { message: "URL must use HTTPS protocol" }));

const minecraftOverridesSchema = z.record(z.string(), cssColorSchema).check(
  z.refine((data) => Object.keys(data).every((key) => /^[0-9a-f]$/.test(key)), {
    message: "Override keys must be single hex characters (0-9, a-f)"
  })
);
// The theme engine puts the id into a CSS selector without escaping it.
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

const shadcnThemeVarsSchema = z.object({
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

const skyCryptThemeExtrasSchema = z.object({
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

const themeModeDefinitionSchema = z.strictObject({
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

export type ThemeModeDefinition = z.infer<typeof themeModeDefinitionSchema>;
export type ThemeV5 = z.infer<typeof themeV5Schema>;
export type ThemeModeName = keyof ThemeV5["modes"];
export type PartialThemeV5 = z.infer<typeof partialThemeV5Schema>;
export type ShadcnThemeVars = z.infer<typeof shadcnThemeVarsSchema>;
export type ShadcnThemeVarKey = keyof ShadcnThemeVars;
export type SkyCryptThemeExtras = z.infer<typeof skyCryptThemeExtrasSchema>;
