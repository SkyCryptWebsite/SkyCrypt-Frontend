<script lang="ts">
  import { formatDate, formatDistanceToNowStrict } from "date-fns";
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import type { MiscOutput } from "#lib/shared/api/orval-generated";

  let { misc }: { misc: MiscOutput } = $props();
</script>

{#if misc.claimed_items != null}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Claimed Items</SectionSubtitle>
    <div class="space-y-0.5">
      {#each Object.entries(misc.claimed_items) as [item, time], index (index)}
        {#if time}
          <AdditionStat text={item.replaceAll("_", " ")} data={formatDistanceToNowStrict(time, { addSuffix: true })}>
            {formatDate(time, "'Claimed on' dd MMMM yyyy 'at' HH:mm")}
          </AdditionStat>
        {/if}
      {/each}
    </div>
  </div>
{/if}
