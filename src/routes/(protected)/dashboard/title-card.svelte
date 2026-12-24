<script lang="ts">
  import * as Card from "$ui/card";
  import type { Snippet } from "svelte";

  type Props = { title: string; description: string; action?: Snippet; children?: Snippet };

  let { title, description, action, children }: Props = $props();
</script>

<Card.Root class="border glass ring-0 glass-bg-card standard:bg-transparent">
  <Card.Header>
    <h1 id="page-title" tabindex="-1" class="text-3xl font-semibold text-balance outline-none">{title}</h1>
    <Card.Description>{description}</Card.Description>
    {#if action}<Card.Action>{@render action()}</Card.Action>{/if}
  </Card.Header>
  {#if children}<Card.Content class="flex gap-3">{@render children()}</Card.Content>{/if}
</Card.Root>
