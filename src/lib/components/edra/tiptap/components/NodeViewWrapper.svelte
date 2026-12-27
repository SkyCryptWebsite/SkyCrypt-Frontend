<script lang="ts">
  import { getContext } from "svelte";
  import type { Snippet } from "svelte";

  let {
    as = "div",
    class: className,
    children,
    ...props
  }: { as?: string; class?: string; children?: Snippet; [key: string]: unknown } = $props();

  let onDragStartCtx = getContext<() => (event: DragEvent) => void>("onDragStart");
  let decorationClasses = getContext<() => string>("decorationClasses");
</script>

<svelte:element
  this={as}
  data-node-view-wrapper=""
  class={[decorationClasses(), className]}
  style="white-space: normal"
  ondragstart={onDragStartCtx()}
  {...props}>
  {#if children}
    {@render children()}
  {/if}
</svelte:element>
