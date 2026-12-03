<script lang="ts">
  import { getAllStatsContext } from "$ctx";
  import type { ItemStats } from "$types";
  import { log } from "evlog/client";
  import { format } from "numerable";
  import { cn } from "#lib/shared/utils";

  type Props = {
    stats: ItemStats;
    title?: string;
    class?: string;
  };

  let { stats, title = "Bonus:", class: classNames }: Props = $props();

  const statsData = $derived(Object.entries(stats));
  const allStats = $derived(getAllStatsContext().current);
</script>

{#if statsData.length > 0}
  <p class={cn("space-x-0.5 leading-6 font-bold text-muted-foreground capitalize", classNames)}>
    <span>{title}</span>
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
      {:else}
        {log.debug({ action: "bonus.unknown_stat", key })}
      {/if}
    {/each}
  </p>
{/if}
