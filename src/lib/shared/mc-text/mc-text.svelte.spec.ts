import { describe, it, vi } from "vitest";
import mcTextToHTML from "#lib/shared/mc-text/parser/mcTextToHTML";
import "../../../routes/layout.css";

vi.mock("$ctx", () => ({
  getEnchantmentsContext: () => ({ current: ["Aqua Affinity I"] })
}));

function sortedClasses(element: Element): string[] {
  return Array.from(element.classList).sort();
}

describe.concurrent("Minecraft Text Parser Tests", () => {
  it.for([..."0123456789abcdef"])("maps §%s to its color variable", (code, { expect }) => {
    expect(mcTextToHTML({ mcString: `§${code}Test` })).toContain(`style="color: var(--§${code});"`);
  });

  it.for([
    ["§l", "font-weight", "700"],
    ["§m", "text-decoration-line", "line-through"],
    ["§n", "text-decoration-line", "underline"],
    ["§o", "font-style", "italic"]
  ])("renders %s with %s: %s", ([code, property, value], { expect, onTestFinished }) => {
    const container = document.createElement("div");
    container.innerHTML = mcTextToHTML({ mcString: `${code}Test` });
    document.body.append(container);
    onTestFinished(() => container.remove());

    expect(getComputedStyle(container.querySelector("span")!).getPropertyValue(property)).toBe(value);
  });

  describe.concurrent("check combined color and formatting codes", () => {
    const domParser = new DOMParser();
    it("check color codes reset format codes", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§5§kObfuscated§5 Not-Obfuscated §kObfuscated" });
      const doc = domParser.parseFromString(result, "text/html");
      const spans = doc.querySelectorAll("span");
      expect(spans.length).toBe(3);
      expect(spans[0].classList.contains("obfuscated")).toBe(true);
      expect(spans[0].textContent).toBe("Obfuscated");
      expect(spans[1].classList.length).toBe(0);
      expect(spans[1].textContent).toBe(" Not-Obfuscated ");
      expect(spans[2].classList.contains("obfuscated")).toBe(true);
      expect(spans[2].textContent).toBe("Obfuscated");
    });

    it("check full reset with §r", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§c§l§nRed Bold Underlined§rPlain Text" });
      const doc = domParser.parseFromString(result, "text/html");
      const spans = doc.querySelectorAll("span");
      expect(spans.length).toBe(2);
      expect(spans[0].style.color).toBe("var(--§c)");
      expect(spans[0].classList.contains("font-bold")).toBe(true);
      expect(spans[0].classList.contains("underline")).toBe(true);
      expect(spans[1].style.color).toBe("");
      expect(spans[1].classList.contains("font-bold")).toBe(false);
      expect(spans[1].classList.contains("underline")).toBe(false);
    });

    it("check mixed colors and formatting", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§4Red §a§lGreen Bold §9§o§nBlue Italic Underline" });
      const doc = domParser.parseFromString(result, "text/html");
      const spans = doc.querySelectorAll("span");
      expect(spans.length).toBe(3);
      expect(spans[0].style.color).toBe("var(--§4)");
      expect(spans[0].classList.length).toBe(0);
      expect(spans[1].style.color).toBe("var(--§a)");
      expect(sortedClasses(spans[1])).toEqual(["font-bold"]);
      expect(spans[2].style.color).toBe("var(--§9)");
      expect(sortedClasses(spans[2])).toEqual(["italic", "underline"]);
    });

    it("keeps previous color for obfuscation after reset marker in lore transfer text", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§5§kX§5 Rift-Transferable §r§kX" });
      const doc = domParser.parseFromString(result, "text/html");
      const spans = doc.querySelectorAll("span");

      expect(spans.length).toBe(3);
      expect(spans[0].style.color).toBe("var(--§5)");
      expect(spans[0].classList.contains("obfuscated")).toBe(true);

      expect(spans[1].style.color).toBe("var(--§5)");
      expect(spans[1].textContent).toBe(" Rift-Transferable ");

      expect(spans[2].style.color).toBe("var(--§5)");
      expect(spans[2].classList.contains("obfuscated")).toBe(true);
      expect(sortedClasses(spans[2])).toEqual(sortedClasses(spans[0]));
    });

    it("drops the previous color when another format code follows §r§k", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§5Purple§r§k§lX" });
      const span = domParser.parseFromString(result, "text/html").querySelectorAll("span")[1];

      expect(span.style.color).toBe("");
      expect(sortedClasses(span)).toEqual(["font-bold", "font-mono", "obfuscated"]);
    });

    it("check empty string handling", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "" });
      expect(result).toBe("<br>");
    });

    it("check string with only formatting codes", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§a§l§n" });
      expect(result).toBe("<br>");
    });

    it("check line break handling", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§aTest" });
      expect(result).toMatch(/Test<\/span><br>$/);
    });

    it("check HTML escaping", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§a<script>alert('xss')</script>" });
      expect(result).not.toContain("<script>");
      expect(result).toContain("&lt;script&gt;");
    });

    it("check max enchant detection with trailing comma", ({ expect }) => {
      const result = mcTextToHTML({ mcString: "§9Aqua Affinity I," });
      const doc = domParser.parseFromString(result, "text/html");
      const span = doc.querySelector("span");
      expect(span?.classList.contains("lore-enchantment")).toBe(true);
    });
  });
});
