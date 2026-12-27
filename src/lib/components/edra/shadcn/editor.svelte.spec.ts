import type { Content, Editor } from "@tiptap/core";
import { CellSelection } from "@tiptap/pm/tables";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";
import EditorHarness from "./EditorHarness.svelte";

const IMAGE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200"/>')}`;

const paragraph = (text: string) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] });

async function open(content: Content[], onFileUpload?: (file: File) => Promise<string>) {
  let editor!: Editor;
  await page.viewport(1000, 900);
  await render(EditorHarness, {
    content: { type: "doc", content } as Content,
    onFileUpload,
    onready: (value: Editor) => (editor = value)
  });
  await expect.element(page.getByLabelText("Post content")).toBeVisible();
  return editor;
}

async function uploadVideo() {
  await page.getByRole("button", { name: "Insert An Video File" }).click();
  await page.getByRole("tab", { name: "File" }).click();
  await userEvent.upload(document.querySelector('input[type="file"]')!, new File(["x"], "clip.mp4"));
  await page.getByRole("dialog").getByRole("button", { name: "Insert video" }).click();
}

const nodeTypes = (editor: Editor) => editor.getJSON().content?.map((node) => node.type);

describe("post editor", () => {
  it.each([
    ["down", "first line", "last line", "start"],
    ["up", "last line", "first line", "end"]
  ])("keeps an image selected when a drag %s ends on it", async (direction, from, to) => {
    const editor = await open([
      paragraph("first line"),
      { type: "image", attrs: { src: IMAGE } },
      paragraph("last line")
    ]);
    const image = document.querySelector<HTMLImageElement>(".tiptap img")!;
    await image.decode();
    const { width, height } = image.getBoundingClientRect();
    await userEvent.dragAndDrop(page.getByText(from), page.elementLocator(image), {
      sourcePosition: { x: 20, y: 10 },
      targetPosition: { x: width / 4, y: direction === "down" ? height - 20 : 20 },
      steps: 10
    });

    let position = 0;
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "image") position = pos;
    });
    const { from: start, to: end } = editor.state.selection;
    expect(editor.state.doc.textBetween(start, end, " ")).not.toContain(to);
    expect(start).toBeLessThanOrEqual(position);
    expect(end).toBeGreaterThan(position);
    await expect.poll(() => image.closest("[data-node-view-wrapper]")?.className).toContain("is-media-selected");
  });

  it("puts an upload where its placeholder is, not at the cursor", async () => {
    let finish!: (src: string) => void;
    const editor = await open(
      [paragraph("first"), { type: "mediaPlaceholder", attrs: { mediaType: "video" } }, paragraph("last")],
      () => new Promise((resolve) => (finish = resolve))
    );
    await uploadVideo();
    await expect.poll(() => finish).toBeDefined();

    editor.commands.insertContentAt(editor.state.doc.content.size - 1, " typed meanwhile");
    finish("https://example.com/clip.mp4");

    await expect.poll(() => nodeTypes(editor)).toEqual(["paragraph", "video", "paragraph"]);
    expect(editor.getText()).toContain("last typed meanwhile");
  });

  it("keeps an upload whose placeholder was deleted meanwhile", async () => {
    let finish!: (src: string) => void;
    const editor = await open(
      [paragraph("first"), { type: "mediaPlaceholder", attrs: { mediaType: "video" } }, paragraph("last")],
      () => new Promise((resolve) => (finish = resolve))
    );
    await uploadVideo();
    await expect.poll(() => finish).toBeDefined();

    const position = editor.state.doc.child(0).nodeSize;
    editor.commands.deleteRange({ from: position, to: position + editor.state.doc.child(1).nodeSize });
    expect(nodeTypes(editor)).toEqual(["paragraph", "paragraph"]);
    finish("https://example.com/clip.mp4");

    await expect.poll(() => nodeTypes(editor)).toContain("video");
    expect(editor.getText()).toContain("first");
    expect(editor.getText()).toContain("last");
  });

  it("resizes an embed, which swallows mouse events of its own", async () => {
    const editor = await open([paragraph("first"), { type: "iframe", attrs: { src: "about:blank" } }]);
    const embed = document.querySelector<HTMLElement>(".tiptap iframe")!;
    const { width, height } = embed.getBoundingClientRect();
    await userEvent.dragAndDrop(page.getByRole("button", { name: "Back" }).last(), page.elementLocator(embed), {
      targetPosition: { x: width / 2, y: height / 2 },
      steps: 10
    });
    expect(parseFloat(editor.getJSON().content?.[1].attrs?.width)).toBeCloseTo(50, -1);
  });

  it("never runs a script from an embed", async () => {
    const script = "javascript:void(parent.document.title='ran')";
    const editor = await open([paragraph("first"), { type: "iframe", attrs: { src: script } }]);
    const embed = document.querySelector(".tiptap iframe")!;
    expect(embed.getAttribute("src")).toBeNull();
    expect(embed.getAttribute("sandbox")).not.toBeNull();

    const paste = (type: string, src: string) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData(type, `<iframe src="${src}"></iframe>`);
      editor.view.dom.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    };
    editor.commands.setContent([paragraph("first")]);
    for (const type of ["text/plain", "text/html"]) {
      paste(type, script);
      expect(nodeTypes(editor), type).not.toContain("iframe");
    }
    paste("text/plain", "https://player.invalid/video");
    await expect
      .poll(() => document.querySelector(".tiptap iframe")?.getAttribute("src"))
      .toBe("https://player.invalid/video");
  });

  it("turns typed image Markdown into an image", async () => {
    const editor = await open([paragraph("")]);
    await page.getByLabelText("Post content").click();
    await userEvent.keyboard("![[alt](https://example.com/picture.png)");
    await expect.poll(() => nodeTypes(editor)).toContain("image");
  });

  it("shows only the row menu for a selected row", async () => {
    const cell = (text: string) => ({ type: "tableCell", content: [paragraph(text)] });
    const editor = await open([
      {
        type: "table",
        content: [
          ["a", "b"],
          ["c", "d"]
        ].map((row) => ({ type: "tableRow", content: row.map(cell) }))
      }
    ]);
    const cells: number[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "tableCell") cells.push(pos);
    });
    await page.getByLabelText("Post content").click();
    editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, cells[0], cells[1])));
    await expect.element(page.getByRole("button", { name: "Move Row Down" })).toBeVisible();
    await expect.element(page.getByRole("button", { name: "Font size: Default" })).not.toBeInTheDocument();
  });
});
