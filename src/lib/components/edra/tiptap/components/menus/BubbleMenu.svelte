<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import type { BubbleMenuPluginProps } from "@tiptap/extension-bubble-menu";
  import { BubbleMenuPlugin } from "@tiptap/extension-bubble-menu";
  import { untrack } from "svelte";
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  interface Props {
    editor: Editor;
    pluginKey?: BubbleMenuPluginProps["pluginKey"];
    options?: BubbleMenuPluginProps["options"];
    shouldShow?: BubbleMenuPluginProps["shouldShow"];
    children: Snippet<[]>;
    class?: string;
  }

  let {
    editor,
    pluginKey = "bubbleMenu",
    options = {},
    shouldShow = null,
    children,
    class: className
  }: Props = $props();

  const registerMenu: Attachment<HTMLDivElement> = (el) => {
    const current = editor;
    if (!current) return;

    untrack(() => {
      el.style.visibility = "hidden";
      el.style.position = "absolute";

      el.remove();

      current.registerPlugin(
        BubbleMenuPlugin({
          editor: current,
          element: el,
          options,
          pluginKey,
          shouldShow
        })
      );
    });

    return () => {
      try {
        current.unregisterPlugin(pluginKey);
      } catch {
        // editor may already be destroyed during navigation
      }
    };
  };
</script>

<div {@attach registerMenu} class={className}>
  {@render children()}
</div>
