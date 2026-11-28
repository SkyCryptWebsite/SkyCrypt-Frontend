<script lang="ts">
  import * as Tooltip from "$ui/tooltip";
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import { formatDate } from "date-fns";
  import type { Snippet } from "svelte";

  let { updatedAt, children }: { updatedAt?: string; children?: Snippet } = $props();

  const label = $derived(
    updatedAt ? `Hasn't updated since ${formatDate(updatedAt, "PP")}` : "Hasn't updated since it left the API"
  );
</script>

<Tooltip.Root>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      <span {...props} class="inline-flex items-center gap-1 align-[-0.125em] text-minecraft-6">
        {#if children}
          {@render children()}
        {:else}
          <TriangleAlertIcon class="ml-1 size-4" aria-hidden="true" />
          <span class="sr-only">{label}</span>
        {/if}
      </span>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content
    class="z-50 max-w-64 rounded-xl border glass bg-transparent p-3 text-sm font-semibold text-pretty glass-bg-popover performance:bg-popover"
    sideOffset={8}>
    <p class="text-foreground">{label}</p>
    <p class="text-muted-foreground">
      The player has hidden this from the API or hasn't been looked up since, so this is the last value SkyCrypt saw.
    </p>
  </Tooltip.Content>
</Tooltip.Root>
