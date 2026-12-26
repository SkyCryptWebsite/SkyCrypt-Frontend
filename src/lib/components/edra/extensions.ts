// Must stay free of `.svelte` imports (directly or transitively): it is imported in Node
// by `getSchema` / `@tiptap/static-renderer` to validate and render stored content.
import type { Extensions, JSONContent } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Subscript from "@tiptap/extension-subscript";
import SuperScript from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import Typography from "@tiptap/extension-typography";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { Audio } from "./tiptap/extensions/audio";
import { Callout } from "./tiptap/extensions/Callout";
import ColorHighlighter from "./tiptap/extensions/ColorHighlighter";
import { DragAcrossMedia } from "./tiptap/extensions/DragAcrossMedia";
import { IFrameExtended } from "./tiptap/extensions/iframe";
import { ImageExtended } from "./tiptap/extensions/image/ImageExtended";
import { Table, TableCell, TableHeader, TableRow } from "./tiptap/extensions/table";
import { VideoExtended } from "./tiptap/extensions/video/VideoExtended";

interface SharedOptions {
  /** Editor-only plugins from StarterKit (history, cursors, trailing node). */
  editor: boolean;
}

/** Nodes and marks shared by the editor and the content schema. */
function sharedExtensions({ editor }: SharedOptions): Extensions {
  return [
    StarterKit.configure({
      undoRedo: editor ? undefined : false,
      dropcursor: editor ? undefined : false,
      gapcursor: editor ? undefined : false,
      trailingNode: editor ? undefined : false,
      orderedList: { HTMLAttributes: { class: "list-decimal" } },
      bulletList: { HTMLAttributes: { class: "list-disc" } },
      heading: { levels: [1, 2, 3, 4] },
      link: { openOnClick: false }
    }),
    Audio,
    Highlight.configure({ multicolor: true }),
    Color,
    Subscript,
    SuperScript,
    TextStyle,
    FontSize,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Table,
    TableHeader,
    TableRow,
    TableCell
  ];
}

/**
 * Every node and mark the editor can persist, without node views or editor-only plugins. Safe to import on the server:
 * `getSchema(getContentExtensions())`.
 */
export function getContentExtensions(): Extensions {
  return [...sharedExtensions({ editor: false }), ImageExtended, VideoExtended, IFrameExtended, Callout];
}

/**
 * Replaces transient editor-only nodes (unfilled media placeholders) with empty paragraphs so `editor.getJSON()` output
 * validates against `getContentExtensions()`.
 */
export function stripTransientNodes(content: JSONContent): JSONContent {
  if (content.type === "mediaPlaceholder") return { type: "paragraph" };
  if (!content.content) return content;
  return { ...content, content: content.content.map(stripTransientNodes) };
}

/** Editor extensions minus the nodes that get Svelte node views in `shadcn/editor.ts`. */
export function getDefaultExtensions(): Extensions {
  return [
    ...sharedExtensions({ editor: true }),
    Placeholder.configure({
      placeholder: ({ node }) => {
        if (node.type.name === "heading") return "What's the title?";
        if (node.type.name === "paragraph") return "Write, or press / for commands";
        return "";
      }
    }),
    Typography,
    ColorHighlighter,
    Markdown,
    DragAcrossMedia
  ];
}
