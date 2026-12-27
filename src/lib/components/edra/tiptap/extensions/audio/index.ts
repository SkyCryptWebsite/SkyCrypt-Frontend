import { Node } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    audio: {
      setAudio: (options: { src: string }) => ReturnType;
    };
  }
}

export const Audio = Node.create({
  name: "audio",
  group: "block",
  draggable: true,
  isolating: true,
  atom: true,
  addAttributes() {
    return { src: { default: null } };
  },
  parseHTML() {
    return [{ tag: "audio" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["audio", { controls: "true", style: "width: 100%;", ...HTMLAttributes }, ["source", HTMLAttributes]];
  },
  addCommands() {
    return {
      setAudio:
        ({ src }) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { src } })
    };
  }
});
