<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import type { Snippet } from "svelte";
  import { setEditor } from "./editorContext";

  const { editor, children }: { editor: Editor; children: Snippet } = $props();

  // The editor is created once per mount, so children only ever need its first value.
  // svelte-ignore state_referenced_locally
  setEditor(editor);
</script>

{@render children()}
