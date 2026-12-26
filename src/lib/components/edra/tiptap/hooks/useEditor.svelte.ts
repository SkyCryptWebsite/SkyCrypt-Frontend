import { browser } from "$app/env";
import { Editor, type EditorOptions } from "@tiptap/core";

export const useEditor = (options: Partial<EditorOptions> = {}) => {
  const editor = browser ? new Editor(options) : undefined;

  $effect(() => () => editor?.destroy());

  return editor;
};
