<script lang="ts">
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import type { MiscOutput } from "#lib/shared/api/orval-generated";
  import { format } from "#lib/shared/helper";
  import Breakdown from "./breakdown.svelte";

  let { misc }: { misc: MiscOutput } = $props();
  const breakdowns = $derived([
    ["Dug Arrows", misc.mythological_event?.burrows_dug_next],
    ["Dug Monsters", misc.mythological_event?.burrows_dug_combat],
    ["Dug Treasure", misc.mythological_event?.burrows_dug_treasure],
    ["Chains Completed", misc.mythological_event?.burrows_chains_complete]
  ] as const);
</script>

{#if misc.mythological_event != null}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Mythological Event</SectionSubtitle>
    <div class="space-y-0.5">
      {#if misc.mythological_event.kills}
        <AdditionStat text="Kills" data={format(misc.mythological_event.kills)} />
      {/if}

      {#each breakdowns as [text, values] (text)}
        {#if values?.total}
          <Breakdown {text} {values} rarityColors={true} label="Rarities used:" />
        {/if}
      {/each}
    </div>
  </div>
{/if}
