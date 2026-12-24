<script lang="ts">
  import * as Card from "$ui/card";
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    description?: string;
    actions?: Snippet;
    children: Snippet;
  };

  let { title, description, actions, children }: Props = $props();
  const id = $props.id();
</script>

<Card.Root
  size="sm"
  class="min-w-0 shrink-0 rounded-xl border bg-background/50 shadow-none ring-0"
  role="region"
  aria-labelledby={id}>
  <Card.Header>
    <Card.Title><h2 {id} class="text-xl font-semibold">{title}</h2></Card.Title>
    {#if description}<Card.Description>{description}</Card.Description>{/if}
    {#if actions}<Card.Action>{@render actions()}</Card.Action>{/if}
  </Card.Header>
  <Card.Content class="flex flex-col gap-4">{@render children()}</Card.Content>
</Card.Root>
