import { toast } from "svelte-sonner";
import { themeV5Schema, type ThemeV5 } from "#lib/shared/themes/schema";
import { getThemeShareURL } from "#lib/shared/themes/sharing";

export async function shareTheme(theme: ThemeV5) {
  const result = themeV5Schema.safeParse(theme);
  if (!result.success) {
    toast.error(result.error.issues[0]?.message ?? "Theme is invalid.");
    return;
  }

  try {
    await navigator.clipboard.writeText(await getThemeShareURL(theme));
    toast.success("Theme URL copied to clipboard!");
  } catch {
    toast.error("Couldn't copy the theme URL.");
  }
}
