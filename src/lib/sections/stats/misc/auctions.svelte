<script lang="ts">
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import type { MiscOutput } from "#lib/shared/api/orval-generated";
  import { format } from "#lib/shared/helper";
  import Breakdown from "./breakdown.svelte";

  let { misc }: { misc: MiscOutput } = $props();
</script>

{#if misc.auctions != null}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Auctions Sold</SectionSubtitle>
    <div class="space-y-0.5">
      <AdditionStat text="Fees" data={format(misc.auctions.fees)} />
      <AdditionStat text="Coins Earned" data={format(misc.auctions.gold_earned)} />
      {#if misc.auctions.total_sold && misc.auctions.total_sold.total !== 0}
        <Breakdown text="Items Sold" values={misc.auctions.total_sold} rarityColors={true} />
      {/if}
    </div>
  </div>

  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>Auctions Bought</SectionSubtitle>
    <div class="space-y-0.5">
      <AdditionStat text="Bids" data={format(misc.auctions.bids)} />
      <AdditionStat text="Highest Bid" data={format(misc.auctions.highest_bid)} />
      <AdditionStat text="Won" data={format(misc.auctions.won)} />
      <AdditionStat text="Coins Spent" data={format(misc.auctions.gold_spent)} />
      {#if misc.auctions.total_bought && misc.auctions.total_bought.total !== 0}
        <Breakdown text="Items Bought" values={misc.auctions.total_bought} rarityColors={true} />
      {/if}
    </div>
  </div>
{/if}
