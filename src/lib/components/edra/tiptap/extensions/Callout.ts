import { mergeAttributes, Node, wrappingInputRule } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    callout: {
      setCallout: () => ReturnType;
    };
  }
}

/** Base callout node; the editor adds its Svelte node view in `shadcn/editor.ts`. */
export const Callout = Node.create({
  name: "callout",
  content: "paragraph+",
  group: "block",
  defining: true,
  draggable: true,

  addAttributes() {
    return {
      emoji: {
        default: "💡"
      }
    };
  },

  addOptions() {
    return {
      HTMLAttributes: {
        class: "callout"
      }
    };
  },

  parseHTML() {
    return [{ tag: "div[class=callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setCallout:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name)
    };
  },

  addInputRules() {
    return [
      wrappingInputRule({
        find: /^\$callout\s*(.*)?\s$/,
        type: this.type,
        getAttributes: (match) => {
          return { emoji: match[1]?.trim() || "💡" };
        }
      })
    ];
  }
});
