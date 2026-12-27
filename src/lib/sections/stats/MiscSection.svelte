<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import DicesIcon from "@lucide/svelte/icons/dices";
  import { Section, SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat } from "#lib/components/stats";
  import { format } from "#lib/shared/helper";
  import Auctions from "./misc/auctions.svelte";
  import Chips from "./misc/chips.svelte";
  import Claimed from "./misc/claimed.svelte";
  import Dragons from "./misc/dragons.svelte";
  import Kills from "./misc/kills.svelte";
  import Mythological from "./misc/mythological.svelte";
  import Uncategorized from "./misc/uncategorized.svelte";
  import Upgrades from "./misc/upgrades.svelte";

  const misc = $derived(getCombinedContext().current?.misc);
</script>

<Section id="Misc">
  {#if misc}
    <div class="contents space-y-4">
      <Chips {misc} />
      <Kills {misc} />
      {@render statCard("Gifts", misc.gifts)}
      {@render statCard("Season of Jerry", misc.season_of_jerry)}
      <Dragons {misc} />
      {@render statCard("Endstone Protector", misc.endstone_protector)}
      {@render statCard("Damage", misc.damage)}
      <Mythological {misc} />
      <Upgrades {misc} />
      <Auctions {misc} />
      <Claimed {misc} />
      <Uncategorized {misc} />
    </div>
  {:else}
    <EmptyStat title="No Data" description="This player doesn't have anything related to Misc" icon={DicesIcon} />
  {/if}
</Section>

{#snippet statCard(title: string, stats: object | undefined)}
  {#if stats != null}
    <div class="space-y-2 rounded-xl border p-4">
      <SectionSubtitle>{title}</SectionSubtitle>
      <div class="space-y-0.5">
        {#each Object.entries(stats) as [text, data], index (index)}
          <AdditionStat text={text.replaceAll("_", " ")} data={format(data, 3)} />
        {/each}
      </div>
    </div>
  {/if}
{/snippet}
