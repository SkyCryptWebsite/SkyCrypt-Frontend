<script lang="ts">
  import { format } from "numerable";
  import { SectionSubtitle } from "#lib/components/sections";
  import type { MiscOutput } from "#lib/shared/api/orval-generated";
  import { formatTime } from "#lib/shared/helper";
  import Breakdown from "./breakdown.svelte";

  let { misc }: { misc: MiscOutput } = $props();
  const dragons = $derived(misc.dragons);
</script>

{#if dragons}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Dragons</SectionSubtitle>
    <div class="space-y-0.5">
      {#if dragons.most_damage?.best}
        <Breakdown
          text="Most Damage"
          values={dragons.most_damage}
          summary="best"
          formatValue={(damage) => format(damage.toFixed(0))} />
      {/if}
      {#if dragons.fastest_kill?.best}
        <Breakdown text="Fastest Kill" values={dragons.fastest_kill} summary="best" formatValue={formatTime} />
      {/if}
      {#if dragons.last_hits != null}
        <Breakdown text="Last Hits" values={dragons.last_hits} />
      {/if}
      {#if dragons.deaths != null}
        <Breakdown text="Deaths" values={dragons.deaths} />
      {/if}
    </div>
  </div>
{/if}
