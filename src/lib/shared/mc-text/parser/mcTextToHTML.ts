import { isMaxEnchantment } from "#lib/shared/helper";
import { BASE_FORMATTING_CODE_REGEX, htmlStringFormatting } from "#lib/shared/mc-text/parser/utils";

const FORMAT_CLASSES: Record<string, string[]> = {
  "§k": ["obfuscated", "font-mono"],
  "§l": ["font-bold"],
  "§m": ["line-through"],
  "§n": ["underline"],
  "§o": ["italic"]
};
const RESET_CLASSES = ["text-inherit", "![text-decoration:none]", "!font-normal", "!not-italic"];

const normalizeEnchantText = (text: string) => text.trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, "");

/** Converts Minecraft text ("§aHello §lWorld") to HTML. `index` staggers the rainbow of maxed enchantments. */
export default function mcTextToHTML({ mcString, index: loreIndex }: { mcString: string; index?: number }): string {
  let classes: string[] = [];
  let color: string | undefined;
  let lastColor: string | undefined;
  let obfuscatedColor: string | undefined;
  let rainbow = false;
  let html = "";

  const items = mcString.split(BASE_FORMATTING_CODE_REGEX).filter((item) => item !== "");
  for (const [index, item] of items.entries()) {
    const code = item.toLowerCase();

    if (/^§[0-9a-f]$/.test(code)) {
      classes = [];
      color = lastColor = `var(--${code})`;
      if (code === "§9") rainbow = true;
      if (code === "§f") rainbow = false;
    } else if (code === "§r") {
      classes = RESET_CLASSES;
      color = obfuscatedColor = undefined;
    } else if (Object.hasOwn(FORMAT_CLASSES, code)) {
      const afterReset = classes === RESET_CLASSES;
      // In "§5§kX§5 Rift-Transferable §r§kX" the last X keeps the color from before the reset.
      obfuscatedColor = afterReset && code === "§k" ? lastColor : undefined;
      classes = [...(afterReset ? [] : classes), ...FORMAT_CLASSES[code]];
    } else {
      const span = document.createElement("span");
      const spanColor = color ?? obfuscatedColor;
      if (spanColor) span.style.color = spanColor;
      const isRainbow = rainbow && isMaxEnchantment(normalizeEnchantText(item));
      if (isRainbow && loreIndex) span.style.animationDelay = `${index * loreIndex * 2}ms`;
      const spanClasses = isRainbow ? [...classes, "lore-enchantment"] : classes;
      if (spanClasses.length) span.classList.add(...spanClasses);
      span.innerHTML = htmlStringFormatting(item);
      html += span.outerHTML;
    }
  }

  return `${html}<br>`;
}
