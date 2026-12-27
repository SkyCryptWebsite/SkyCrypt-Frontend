<script lang="ts">
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import type { MiscOutput } from "#lib/shared/api/orval-generated";
  import { formatNumber } from "#lib/shared/helper";

  let { misc }: { misc: MiscOutput } = $props();
</script>

{#if misc.uncategorized}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Uncategorized</SectionSubtitle>
    <div class="space-y-0.5">
      <AdditionStat text="Soulflow" data={formatNumber(misc.uncategorized.soulflow as number)} />
      <AdditionStat
        text="Bank Cooldown"
        data={misc.uncategorized.personal_bank as string}
        maxed={misc.uncategorized.personal_bank === "None"} />
    </div>
  </div>
{/if}
