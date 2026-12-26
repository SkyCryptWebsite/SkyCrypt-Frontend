/** @see {@link https://minecraft.wiki/w/Formatting_codes} */
export const BASE_FORMATTING_CODE_REGEX: RegExp = /([§][0-9a-fA-FklmnorKLMNOR])/g;

export function htmlStringFormatting(text: string): string {
  return (
    text
      // First handle & character, but avoid breaking existing HTML entities
      // Use negative lookahead to prevent double-encoding existing HTML entities
      .replace(/&(?!(?:amp|lt|gt|quot|#39|#x[0-9A-Fa-f]+|#[0-9]+);)/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/\n/g, "<br/>")
  );
}
