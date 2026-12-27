<script lang="ts">
  import { Button } from "$ui/button";
  import { autoPlacement } from "@floating-ui/dom";
  import GripVertical from "@lucide/svelte/icons/grip-vertical";
  import { DragHandlePlugin, normalizeNestedOptions } from "@tiptap/extension-drag-handle";
  import { onMount } from "svelte";
  import { getEditor } from "../tiptap";

  const pluginKey = "globalDragHandle";
  let element = $state(document.createElement("div"));

  const editor = getEditor();

  onMount(() => {
    const plugin = DragHandlePlugin({
      element,
      pluginKey,
      editor,
      computePositionConfig: {
        strategy: "absolute",
        middleware: [
          autoPlacement({
            allowedPlacements: ["left", "left-start"]
          })
        ]
      },
      nestedOptions: normalizeNestedOptions(false)
    });
    editor?.registerPlugin(plugin.plugin);
    return () => editor?.unregisterPlugin(pluginKey);
  });
</script>

<div bind:this={element} class="z-0!" style="visibility: hidden;">
  <Button
    variant="ghost"
    tabindex={-1}
    aria-label="Move block"
    class="z-0! size-7! rounded-sm opacity-60 hover:opacity-100 focus-visible:opacity-100 active:opacity-100">
    <GripVertical />
  </Button>
</div>
