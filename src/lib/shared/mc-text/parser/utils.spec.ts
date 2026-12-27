import { describe, it } from "vitest";
import { BASE_FORMATTING_CODE_REGEX, htmlStringFormatting } from "./utils";

describe.concurrent("htmlStringFormatting() - HTML entity escaping", () => {
  it("handles combined HTML entities", ({ expect }) => {
    expect(htmlStringFormatting("&<>\"'test")).toBe("&amp;&lt;&gt;&quot;&#39;test");
  });

  it("handles newlines with HTML entities", ({ expect }) => {
    expect(htmlStringFormatting("<div>\nContent\n</div>")).toBe("&lt;div&gt;<br/>Content<br/>&lt;/div&gt;");
  });

  it("preserves already encoded entities (does not double-encode)", ({ expect }) => {
    expect(htmlStringFormatting("&amp;")).toBe("&amp;");
    expect(htmlStringFormatting("&lt;")).toBe("&lt;");
    expect(htmlStringFormatting("&gt;")).toBe("&gt;");
    expect(htmlStringFormatting("&quot;")).toBe("&quot;");
    expect(htmlStringFormatting("&#39;")).toBe("&#39;");
  });

  it("handles mixed encoded and unencoded content", ({ expect }) => {
    expect(htmlStringFormatting("&amp; & <")).toBe("&amp; &amp; &lt;");
  });
});

describe("BASE_FORMATTING_CODE_REGEX - Minecraft formatting code matching", () => {
  it("matches every code in either case and nothing else", ({ expect }) => {
    const valid = [..."0123456789abcdefklmnorABCDEFKLMNOR"].map((c) => `§${c}`);
    const invalid = [..."ghijpqstuvwxyz"].map((c) => `§${c}`);
    expect([...valid, ...invalid].join("").match(BASE_FORMATTING_CODE_REGEX)).toEqual(valid);
  });
});
