<script lang="ts">
  import type { NodeViewProps } from "@tiptap/core";
  import MediaExtended from "./MediaExtended.svelte";

  const props: NodeViewProps = $props();
</script>

<MediaExtended {...props}>
  {const { src, title } = $derived(props.node.attrs)}
  <!-- svelte-ignore a11y_media_has_caption -->
  <video preload="none" {src} playsinline controls {title}></video>
</MediaExtended>
