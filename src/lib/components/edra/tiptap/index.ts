export { getEditor } from "./components/editorContext";
export { default as Tiptap } from "./components/Tiptap.svelte";
export { default as TiptapContent } from "./components/TiptapContent.svelte";
export { default as NodeViewContent } from "./components/NodeViewContent.svelte";
export { default as NodeViewWrapper } from "./components/NodeViewWrapper.svelte";
export { useEditor } from "./hooks/useEditor.svelte.js";
export { useEditorTransaction } from "./hooks/useEditorTransaction.svelte.js";
export { SvelteNodeViewRenderer } from "./renderers/SvelteNodeViewRenderer";
export { SvelteRenderer } from "./renderers/SvelteRenderer.svelte.js";

export * from "@tiptap/core";
export * from "./components/menus";
