import { describe, expect, it } from "vitest";
import { assertValidContent, isSafeHref, renderContent } from "./rich-text";

const doc = (...content: object[]) => ({ type: "doc", content });
const text = (value: string, marks?: object[]) => ({ type: "text", text: value, marks });
const link = (href: string) =>
  doc({ type: "paragraph", content: [text("click", [{ type: "link", attrs: { href } }])] });

describe("renderContent", () => {
  it("renders the editor's nodes as HTML", () => {
    const html = renderContent(
      doc(
        { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
        { type: "paragraph", content: [text("Bold", [{ type: "bold" }])] },
        { type: "image", attrs: { src: "https://media.example/a.png", alt: 'A "quote"', title: "Caption" } },
        { type: "callout", attrs: { emoji: "🔥" }, content: [{ type: "paragraph", content: [text("Note")] }] }
      )
    );
    expect(html).toContain("<h2");
    expect(html).toContain("<strong>Bold</strong>");
    expect(html).toContain('<img src="https://media.example/a.png" alt="A &quot;quote&quot;"');
    expect(html).toContain("<figcaption>Caption</figcaption>");
    expect(html).toMatch(/<aside class="callout">.*🔥.*Note/);
  });

  it("keeps the width, side and caption set in the editor", () => {
    const media = (type: string, attrs: object) =>
      renderContent(doc({ type, attrs: { src: "https://www.youtube.com/embed/a", ...attrs } }));
    for (const type of ["image", "video", "iframe"]) {
      const centered = media(type, { width: "57.3%", align: "center", title: "A <b>caption</b>" });
      expect(centered, type).toContain('<figure style="width:57.3%;margin-inline:auto">');
      expect(centered, type).toContain("<figcaption>A &lt;b&gt;caption&lt;/b&gt;</figcaption></figure>");
      expect(media(type, { width: "50%", align: "right" }), type).toContain(
        '<figure style="width:50%;margin-inline-start:auto">'
      );
      for (const width of ["100%", "560", '5%;position:fixed"', null])
        expect(media(type, { width }), type).toContain("<figure>");
    }
  });

  it("renders task lists with checkboxes visitors can't change", () => {
    const item = (checked: boolean, ...content: object[]) => ({ type: "taskItem", attrs: { checked }, content });
    const nested = { type: "taskList", content: [item(false, { type: "paragraph", content: [text("Inner")] })] };
    expect(
      renderContent(
        doc({
          type: "taskList",
          content: [item(true, { type: "paragraph", content: [text('Ship "it"', [{ type: "bold" }])] }, nested)]
        })
      )
    ).toBe(
      '<ul class="contains-task-list"><li class="task-list-item">' +
        '<input type="checkbox" disabled checked aria-label="Ship &quot;it&quot;" />' +
        '<div><p><strong>Ship "it"</strong></p>' +
        '<ul class="contains-task-list"><li class="task-list-item">' +
        '<input type="checkbox" disabled aria-label="Inner" /><div><p>Inner</p></div></li></ul>' +
        "</div></li></ul>"
    );
  });

  it("drops unsafe links and media", () => {
    expect(renderContent(link("javascript:alert(1)"))).not.toContain("href");
    expect(renderContent(link("/newsroom/post"))).toContain('<a href="/newsroom/post">');
    expect(renderContent(link("https://example.com"))).toContain('rel="noopener noreferrer nofollow"');
    expect(renderContent(doc({ type: "iframe", attrs: { src: "https://evil.example/" } }))).not.toContain("iframe");
    expect(renderContent(doc({ type: "image", attrs: { src: "javascript:alert(1)" } }))).not.toContain("img");
  });

  it("leaves out the styling of pasted table cells", () => {
    const cell = (type: string) => ({ type, attrs: { style: "position:fixed" }, content: [{ type: "paragraph" }] });
    const table = { type: "table", content: [{ type: "tableRow", content: [cell("tableHeader"), cell("tableCell")] }] };
    expect(() => assertValidContent(doc(table))).not.toThrow();
    expect(renderContent(doc(table))).not.toContain("position");
  });

  it("escapes text", () => {
    expect(renderContent(doc({ type: "paragraph", content: [text("<script>")] }))).toContain("&lt;script&gt;");
  });
});

describe("assertValidContent", () => {
  it("accepts valid posts and rejects bad ones", () => {
    expect(() => assertValidContent(link("https://example.com"))).not.toThrow();
    expect(() => assertValidContent(link("javascript:alert(1)"))).toThrow();
    expect(() => assertValidContent(doc({ type: "nope" }))).toThrow();
    expect(() => assertValidContent(doc({ type: "mediaPlaceholder" }))).toThrow();
  });

  it("still accepts and renders headings with the ids older posts were saved with", () => {
    const old = doc({ type: "heading", attrs: { level: 2, id: "a", "data-toc-id": "a" }, content: [text("Title")] });
    expect(() => assertValidContent(old)).not.toThrow();
    expect(renderContent(old)).toBe("<h2>Title</h2>");
  });

  it("only allows text and links in banners", () => {
    expect(() => assertValidContent(link("/newsroom"), "banner")).not.toThrow();
    expect(() => assertValidContent(doc({ type: "heading", attrs: { level: 1 } }), "banner")).toThrow();
  });

  it("allows site paths and anchors but not protocol-relative links", () => {
    expect(isSafeHref("/newsroom")).toBe(true);
    for (const href of ["//evil.example", "/\\evil.example", "/\t/evil.example"])
      expect(isSafeHref(href), href).toBe(false);
    expect(isSafeHref("#section")).toBe(true);
    expect(isSafeHref("mailto:team@example.com")).toBe(true);
  });
});
