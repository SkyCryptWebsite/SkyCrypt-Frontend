<script lang="ts">
  import { cn, type WithElementRef, type WithoutChildren } from "$utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithoutChildren<WithElementRef<HTMLAttributes<HTMLDivElement>>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="skeleton"
  // Custom modification to shadcn
  class={cn("animate-pulse rounded-2xl bg-foreground/10", className)}
  {...restProps}>
</div>
