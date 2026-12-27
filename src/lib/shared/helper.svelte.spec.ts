import { describe, it, vi } from "vitest";
import { renderLore } from "#lib/shared/helper";

vi.mock("$ctx", () => ({
  getEnchantmentsContext: () => ({ current: [] })
}));

describe.concurrent("renderLore Tests", () => {
  it("handles empty string input", ({ expect }) => {
    const result = renderLore("");
    expect(result).toBe("<br>");
  });

  it("keeps regular spaces so tooltip text can wrap", ({ expect }) => {
    const result = renderLore("Caught within 7-16 minutes after");

    expect(result).not.toContain("&nbsp;");
    expect(result).not.toContain("\u00A0");
  });

  it("keeps numeric ranges on one line with the font's own hyphen", ({ expect }) => {
    expect(renderLore("Caught within 7-16 minutes")).toContain('<span class="whitespace-nowrap">7-16</span> minutes');
  });

  it("formats timestamps", ({ expect }) => {
    const loreWithTimestamp = "§7Created: {TIMESTAMP:1771092600000}";
    const result = renderLore(loreWithTimestamp);

    expect(result).not.toContain("{TIMESTAMP:");
    expect(result).toContain("Feb 14, 2026");
  });

  it("handles invalid timestamp gracefully", ({ expect }) => {
    const loreWithInvalidTimestamp = "§7Created: {TIMESTAMP:invalid}";
    const result = renderLore(loreWithInvalidTimestamp);

    expect(result).toContain("{TIMESTAMP:invalid}");
  });
});
