<script lang="ts">
  import * as Tooltip from "$ui/tooltip";
  import type { Snippet } from "svelte";

  interface Props {
    tooltip: string;
    /** Spread the props on the button itself: a trigger around it would be a second, unnamed button. */
    children: Snippet<[Record<string, unknown>]>;
    shortCut?: string;
  }

  const { tooltip, children, shortCut }: Props = $props();
</script>

<Tooltip.Provider delayDuration={100}>
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props })}
        {@render children({ "aria-label": tooltip, ...props })}
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content>
      <span>{tooltip}</span>
      {#if shortCut}
        <span class="rounded bg-background p-0.5 text-primary">{shortCut}</span>
      {/if}
    </Tooltip.Content>
  </Tooltip.Root>
</Tooltip.Provider>
