<script lang="ts">
  import type { NodeViewProps } from "@tiptap/core";
  import { EMBED_SANDBOX, isHttps } from "../../tiptap/extensions/iframe";
  import MediaExtended from "./MediaExtended.svelte";

  const props: NodeViewProps = $props();
  const { src, title, height } = $derived(props.node.attrs);
</script>

<MediaExtended {...props}>
  <iframe
    class="m-0 w-full"
    sandbox={EMBED_SANDBOX}
    referrerpolicy="strict-origin-when-cross-origin"
    allowfullscreen
    title={title || "Embedded content"}
    {height}
    src={isHttps(src) ? src : undefined}></iframe>
</MediaExtended>
