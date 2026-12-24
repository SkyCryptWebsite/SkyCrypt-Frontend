<script lang="ts">
  import * as Card from "$ui/card";
  import type { Snippet } from "svelte";

  type Props = { title: string; description?: Snippet | string; action?: Snippet; children: Snippet };

  let { title, description, action, children }: Props = $props();
  const id = $props.id();
</script>

<Card.Root class="border glass ring-0 glass-bg-card standard:bg-transparent" role="region" aria-labelledby={id}>
  <Card.Header>
    <Card.Title><h2 {id}>{title}</h2></Card.Title>
    {#if description}
      <Card.Description>
        {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
      </Card.Description>
    {/if}
    {#if action}<Card.Action>{@render action()}</Card.Action>{/if}
  </Card.Header>
  <Card.Content class="flex flex-col gap-4">{@render children()}</Card.Content>
</Card.Root>
