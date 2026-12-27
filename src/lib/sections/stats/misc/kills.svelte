<script lang="ts">
  import { Separator } from "$ui/separator";
  import VirtualList from "svelte-tiny-virtual-list";
  import ScrollAreaItems from "#lib/components/ScrollAreaItems.svelte";
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import type { MiscKill, MiscOutput } from "#lib/shared/api/orval-generated";
  import { format } from "#lib/shared/helper";

  let { misc }: { misc: MiscOutput } = $props();
</script>

{#if misc.kills != null}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Kills</SectionSubtitle>
    <div class="space-y-0.5">
      <AdditionStat text="Total Kills" data={format(misc.kills.total_kills)} />
      <AdditionStat text="Total Deaths" data={format(misc.kills.total_deaths)} />
    </div>
    {#if (misc.kills.kills && misc.kills.kills.length > 0) || (misc.kills.deaths && misc.kills.deaths.length > 0)}
      <ScrollAreaItems>
        {#if misc.kills.kills}
          {@render killList("Kills", misc.kills.kills)}
        {/if}
        {#if misc.kills.deaths}
          {@render killList("Deaths", misc.kills.deaths)}
        {/if}
      </ScrollAreaItems>
    {/if}
  </div>
{/if}

{#snippet killList(title: string, list: MiscKill[])}
  <div class="flex min-w-88 flex-col gap-1 rounded-xl border bg-background/50 py-4 @md:min-w-96">
    <div class="flex w-full items-center justify-center gap-1.5 text-center font-semibold">{title}</div>
    <Separator class="bg-primary" />
    <VirtualList height={320} width="100%" itemCount={list.length} itemSize={20}>
      {#snippet item({ index, style })}
        <div {style} class="px-4 font-semibold whitespace-nowrap">
          <div class="inline-block text-muted-foreground">#{index + 1}</div>
          <div class="inline-block text-foreground">{list[index].name}</div>
          <div class="inline-block text-muted-foreground">: {format(list[index].amount)}</div>
        </div>
      {/snippet}
    </VirtualList>
  </div>
{/snippet}
