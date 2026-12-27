<script lang="ts">
  import { getAllStatsContext } from "$ctx";
  import type { ItemStats } from "$types";
  import { format } from "#lib/shared/helper";

  let { stats }: { stats: ItemStats } = $props();

  const statsData = $derived(Object.entries(stats));
  const allStats = $derived(getAllStatsContext().current);
</script>

{#if statsData.length > 0}
  <p class="space-x-0.5 leading-6 font-bold text-muted-foreground capitalize">
    <span>Bonus:</span>
    {#each statsData as [key, value], index (index)}
      {const displayKey = $derived(allStats.find((stat) => stat.id === key))}
      {#if displayKey}
        <span class="text-minecraft-{displayKey.color}">
          {format(value)}{displayKey.suffix}
          {displayKey.nameTiny}
        </span>
        {#if statsData.length - 1 !== index}
          // {" "}
        {/if}
      {/if}
    {/each}
  </p>
{/if}
