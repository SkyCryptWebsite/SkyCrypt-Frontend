import { mergeAttributes, Node } from "@tiptap/core";
import { mediaAttributes } from "../media-attributes";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: {
      setVideo: (options: { src: string }) => ReturnType;
    };
  }
}

/** Base video node; the editor adds its Svelte node view in `shadcn/editor.ts`. */
export const VideoExtended = Node.create({
  name: "video",

  group: "block",

  draggable: true,

  addAttributes: () => mediaAttributes,

  parseHTML() {
    return [{ tag: 'video[src]:not([src^="data:"])' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["video", mergeAttributes({ controls: "true", preload: "none", playsinline: "true" }, HTMLAttributes)];
  },

  addCommands() {
    return {
      setVideo:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options })
    };
  }
});
