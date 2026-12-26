<script lang="ts">
  import type { NodeViewProps } from "@tiptap/core";
  import MediaExtended from "./MediaExtended.svelte";

  const props: NodeViewProps = $props();
</script>

<MediaExtended {...props}>
  <iframe class="m-0 w-full" {...props.node.attrs}></iframe>
</MediaExtended>
