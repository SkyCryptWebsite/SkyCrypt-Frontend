import type { Content, Editor } from "@tiptap/core";
import { CellSelection } from "@tiptap/pm/tables";
import { describe, expect, it, vi } from "vitest";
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

const table = (...rows: string[][]) => ({
  type: "table",
  content: rows.map((row) => ({
    type: "tableRow",
    content: row.map((text) => ({ type: "tableCell", content: [paragraph(text)] }))
  }))
});

const transferOf = (...files: File[]) => {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  return transfer;
};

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
    await userEvent.dragAndDrop(page.getByRole("slider", { name: "Media width" }).last(), page.elementLocator(embed), {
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

  it("resizes media with the arrow keys", async () => {
    const editor = await open([paragraph("first"), { type: "image", attrs: { src: IMAGE } }]);
    (page.getByRole("slider", { name: "Media width" }).last().element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowRight}");
    expect(editor.getJSON().content?.[1].attrs?.width).toBe("95%");
  });

  it("only inserts media from an https link", async () => {
    const editor = await open([paragraph("first"), { type: "mediaPlaceholder", attrs: { mediaType: "image" } }]);
    await page.getByRole("button", { name: "Insert An Image File" }).click();
    const dialog = page.getByRole("dialog");
    for (const link of ["", "abc", "http://example.com/picture.png"]) {
      await dialog.getByLabelText("Link to the image").fill(link);
      await dialog.getByRole("button", { name: "Insert image" }).click();
      expect(nodeTypes(editor), link).not.toContain("image");
    }
    await dialog.getByLabelText("Link to the image").fill("https://example.com/picture.png");
    await dialog.getByRole("button", { name: "Insert image" }).click();
    await expect.poll(() => nodeTypes(editor)).toContain("image");
    expect(nodeTypes(editor)).not.toContain("mediaPlaceholder");
  });

  it("uploads pasted and dropped files and puts them where they landed", async () => {
    const uploads: ((src: string) => void)[] = [];
    const editor = await open(
      [paragraph("first"), paragraph("last")],
      () => new Promise((resolve) => uploads.push(resolve))
    );
    const event = { bubbles: true, cancelable: true };
    editor.commands.setTextSelection(6);
    const clipboardData = transferOf(new File(["x"], "shot.png", { type: "image/png" }));
    editor.view.dom.dispatchEvent(new ClipboardEvent("paste", { clipboardData, ...event }));
    await expect.poll(() => uploads.length).toBe(1);
    editor.commands.insertContentAt(1, "typed meanwhile ");
    uploads[0]("https://example.com/shot.png");
    await expect.poll(() => nodeTypes(editor)).toEqual(["paragraph", "image", "paragraph"]);
    expect(editor.getText()).toContain("typed meanwhile first");

    const last = page.getByText("last").element();
    const { right, top, height } = last.getBoundingClientRect();
    const dataTransfer = transferOf(new File(["x"], "clip.mp4", { type: "video/mp4" }));
    const drop = new DragEvent("drop", { dataTransfer, clientX: right - 5, clientY: top + height / 2, ...event });
    last.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    await expect.poll(() => uploads.length).toBe(2);
    uploads[1]("https://example.com/clip.mp4");
    await expect.poll(() => nodeTypes(editor)?.slice(0, 4)).toEqual(["paragraph", "image", "paragraph", "video"]);
  });

  it("duplicates media next to itself, not at the cursor", async () => {
    const editor = await open([paragraph("first"), { type: "image", attrs: { src: IMAGE } }, paragraph("last")]);
    editor.commands.setTextSelection(3);
    await page.getByRole("button", { name: "More Options" }).click({ force: true });
    await page.getByRole("menuitem", { name: "Duplicate" }).click();
    expect(nodeTypes(editor)).toEqual(["paragraph", "image", "image", "paragraph"]);
  });

  it("describes an image for screen readers", async () => {
    const editor = await open([paragraph("first"), { type: "image", attrs: { src: IMAGE } }]);
    await page.getByRole("button", { name: "Alt text" }).click({ force: true });
    await page.getByRole("dialog").getByLabelText("Alt text").fill("A dragon");
    expect(editor.getJSON().content?.[1].attrs?.alt).toBe("A dragon");
  });

  it("moves up in the slash menu with Shift+Tab", async () => {
    const editor = await open([paragraph("")]);
    await page.getByLabelText("Post content").click();
    await userEvent.keyboard("/");
    await expect.element(page.getByText("Heading 2")).toBeVisible();
    await userEvent.keyboard("{Tab}{Shift>}{Tab}{/Shift}{Enter}");
    await expect.poll(() => editor.getJSON().content?.[0].attrs?.level).toBe(1);
  });

  it("keeps the last whole emoji typed as a callout's icon", async () => {
    const editor = await open([{ type: "callout", attrs: { emoji: "💡" }, content: [paragraph("note")] }]);
    await page.getByRole("button", { name: "💡" }).click();
    const input = page.getByLabelText("Emoji Icon");
    for (const emoji of ["🇳🇱", "👨🏽‍👩🏽‍👧🏽‍👦🏽", "🔥"]) {
      await input.fill(`${editor.getJSON().content?.[0].attrs?.emoji}${emoji}`);
      expect(editor.getJSON().content?.[0].attrs?.emoji).toBe(emoji);
      await expect.element(input).toHaveValue(emoji);
    }
  });

  it("leaves no mark behind when a text gets the default size again", async () => {
    const editor = await open([paragraph("first")]);
    editor.commands.selectAll();
    for (const size of ["Large 1.25rem", "Default"]) {
      await page
        .getByRole("button", { name: /^Font size/ })
        .first()
        .click();
      await page.getByRole("menuitem", { name: size, exact: true }).click();
    }
    expect(editor.getJSON().content?.[0].content?.[0].marks).toBeUndefined();
  });

  it("moves a block by its drag handle", async () => {
    const editor = await open([paragraph("first"), paragraph("second"), paragraph("third")]);
    await page.getByText("first").hover();
    const handle = page.getByRole("button", { name: "Move block" });
    await expect.element(handle).toBeVisible();
    await userEvent.dragAndDrop(handle, page.getByText("third"), { targetPosition: { x: 40, y: 20 }, steps: 10 });
    await expect.poll(() => editor.getText({ blockSeparator: " " })).toBe("second third first");
  });

  it("leaves a table alone when deleting it is cancelled", async () => {
    const editor = await open([table(["a", "b"])]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    editor.commands.setTextSelection(4);
    await page.getByRole("button", { name: "Table", exact: true }).click();
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelectorAll(".tiptap table")).toHaveLength(1);
    confirm.mockReturnValue(true);
    await page.getByRole("button", { name: "Table", exact: true }).click();
    expect(document.querySelectorAll(".tiptap table")).toHaveLength(0);
    confirm.mockRestore();
  });

  it("keeps a table's grips while typing, and works them from the keyboard", async () => {
    const editor = await open([table(["a", "b"], ["c", "d"])]);
    editor.commands.setTextSelection(4);
    const grip = page.getByRole("button", { name: "Select Row" }).last().element() as HTMLElement;
    editor.commands.insertContent("typed");
    expect(grip.isConnected).toBe(true);

    grip.focus();
    await userEvent.keyboard("{Enter}");
    expect(editor.state.selection).toBeInstanceOf(CellSelection);
    expect((editor.state.selection as CellSelection).isRowSelection()).toBe(true);

    for (const name of ["Add Row", "Add Column"]) {
      (page.getByRole("button", { name }).element() as HTMLElement).focus();
      await userEvent.keyboard("{Enter}");
    }
    expect(document.querySelectorAll(".tiptap tr")).toHaveLength(3);
    expect(document.querySelectorAll(".tiptap tr:first-child :is(td, th)")).toHaveLength(3);
    expect(editor.getText().trim().split(/\s+/)).toEqual(["typeda", "b", "c", "d"]);
  });

  it("shows only the row menu for a selected row", async () => {
    const editor = await open([table(["a", "b"], ["c", "d"])]);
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
