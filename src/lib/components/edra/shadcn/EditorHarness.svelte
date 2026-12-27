<script lang="ts">
  import type { Content, Editor } from "@tiptap/core";
  import { createEditor, Edra } from ".";
  import "../../../../routes/layout.css";

  interface Props {
    content: Content;
    onFileUpload?: (file: File) => Promise<string>;
    onready: (editor: Editor) => void;
  }
  const { content, onFileUpload = () => Promise.reject(new Error("no upload")), onready }: Props = $props();

  // svelte-ignore state_referenced_locally
  const editor = createEditor({ content, label: "Post content", onFileUpload, onUpdate: () => {} });
  // svelte-ignore state_referenced_locally
  if (editor) onready(editor);
</script>

{#if editor}
  <Edra.Root {editor}>
    <Edra.Toolbar class="h-auto flex-wrap" />
    <Edra.BubbleMenu />
    <Edra.DragHandle />
    <Edra.Content class="min-h-[45svh] px-12 py-6" />
  </Edra.Root>
{/if}
