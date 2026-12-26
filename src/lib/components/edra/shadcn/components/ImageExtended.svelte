<script lang="ts">
  import type { NodeViewProps } from "@tiptap/core";
  import MediaExtended from "./MediaExtended.svelte";

  const props: NodeViewProps = $props();
</script>

<MediaExtended {...props}>
  {const { src, alt, title } = $derived(props.node.attrs)}
  <img {src} {alt} {title} class="m-0 object-cover" />
</MediaExtended>
