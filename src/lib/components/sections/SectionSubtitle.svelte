<script lang="ts">
  import type { Snippet } from "svelte";
  import { cn } from "#lib/shared/utils";

  let { children, class: className }: { children?: Snippet; class?: string } = $props();
</script>

<h4 class={cn("text-xl font-semibold text-foreground capitalize", className)}>
  {@render children?.()}
</h4>
