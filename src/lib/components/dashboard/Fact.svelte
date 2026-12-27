<script lang="ts">
  import { cn } from "$utils";
  import type { Snippet } from "svelte";

  type Props = { label: string; class?: string; children: Snippet };

  let { label, class: className, children }: Props = $props();
</script>

<!-- The stats page's "Label: value" line; goes inside a `<dl>`. -->
<div class={cn("flex min-w-0 flex-wrap items-center gap-x-1.5 font-bold", className)}>
  <dt class="text-muted-foreground">{label}:</dt>
  <dd class="min-w-0 wrap-anywhere">{@render children()}</dd>
</div>
