<script lang="ts">
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { getEditor } from "./editorContext";

  const { class: className }: { class: string } = $props();

  const editor = getEditor();

  const mountEditor: Attachment<HTMLDivElement> = (element) => {
    // Node views mount inside this; tracking the state they read would mount the editor again.
    untrack(() => {
      element.append(...editor.view.dom.parentNode!.childNodes);
      editor.setOptions({ element });
      editor.createNodeViews();
    });
  };
</script>

<div {@attach mountEditor} class={className}></div>
