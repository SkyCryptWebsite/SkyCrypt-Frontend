<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import { formatDate } from "date-fns";
  import { format } from "numerable";
  import { Chip, SearchTabs } from "#lib/components/misc";
  import { AdditionStat } from "#lib/components/stats";
  import type { AttributeShard } from "#lib/shared/api/orval-generated";
  import { RARITIES } from "#lib/shared/constants/rarities";
  import { getRarityClass, renderLore, titleCase } from "#lib/shared/helper";
  import { cn } from "#lib/shared/utils";

  const hunting = $derived(getCombinedContext().current?.skills?.hunting);
  const allShards = $derived(hunting?.shards ?? []);

  const getFamilyText = (shard: AttributeShard) => shard.family?.filter(Boolean).join(", ") ?? "";
  const getShardRarity = (shard: AttributeShard) => shard.rarity?.toLowerCase() || "common";
  const isMaxed = (shard: AttributeShard) =>
    (shard.maxSyphon ?? 0) > 0 && (shard.syphoned ?? 0) >= (shard.maxSyphon ?? 0);
  const hasProgress = (shard: AttributeShard) =>
    (shard.owned ?? 0) > 0 || (shard.syphoned ?? 0) > 0 || shard.capturedTimestamp != null;
  const getBucket = (shard: AttributeShard) => {
    if (isMaxed(shard)) return 0;
    if (hasProgress(shard)) return 1;
    return 2;
  };

  const maxedShards = $derived(allShards.filter(isMaxed).length);

  const sortedShards = $derived(
    [...allShards].sort(
      (a, b) =>
        getBucket(a) - getBucket(b) ||
        (b.syphoned ?? 0) - (a.syphoned ?? 0) ||
        (a.name ?? "").localeCompare(b.name ?? "")
    )
  );

  const shardTabs = $derived.by(() => {
    const presentRarities = new Set(allShards.map((shard) => getShardRarity(shard)));
    const orderedRarities = RARITIES.filter((rarity) => presentRarities.has(rarity));
    const extraRarities = [...presentRarities]
      .filter((rarity) => !RARITIES.includes(rarity))
      .sort((a, b) => a.localeCompare(b));

    return [...orderedRarities, ...extraRarities].map((rarity) => ({
      value: rarity,
      label: titleCase(rarity),
      items: sortedShards.filter((shard) => getShardRarity(shard) === rarity),
      triggerClass: getRarityClass(rarity, "text", true),
      activeClass: getRarityClass(rarity, "bg", true)
    }));
  });
</script>

{#if hunting}
  <div class="contents space-y-4">
    <div class="rounded-xl border p-4">
      <div class="space-y-0.5">
        <AdditionStat
          text="Unlocked"
          data={`${hunting.unlocked} / ${hunting.maxUnlocked}`}
          maxed={(hunting.unlocked ?? 0) >= (hunting.maxUnlocked ?? 0)} />
        <AdditionStat
          text="Syphoned"
          data={`${hunting.syphoned} / ${hunting.maxSyphoned}`}
          maxed={(hunting.syphoned ?? 0) >= (hunting.maxSyphoned ?? 0)} />
        <AdditionStat text="Maxed Shards" data={maxedShards} />
        <AdditionStat text="Shards Listed" data={allShards.length} />
      </div>
    </div>

    {#if hunting.shards}
      <SearchTabs
        tabs={shardTabs}
        placeholder="Search shards, abilities, or families"
        searchKeys={(shard) => [shard.name, shard.abilityName, getFamilyText(shard)]}
        itemKey={(shard, index) => shard.shardId ?? `${shard.name}-${index}`}>
        {#snippet item(shard)}
          {const hasMaxed = $derived(isMaxed(shard))}
          {const familyText = $derived(getFamilyText(shard))}
          {const rarityClass = $derived(getRarityClass(getShardRarity(shard), "text"))}
          <Chip image={{ src: shard.texture ?? "" }} class="w-fit max-w-full">
            <div class="min-w-0 font-bold">
              <div class={cn("truncate", rarityClass, hasMaxed && "text-accent-2")}>{shard.name}</div>
              <div class="mt-1 space-y-0.5 text-sm wrap-break-word whitespace-normal">
                <div class={hasMaxed ? "text-accent-4" : undefined}>
                  <span class="opacity-60">Syphoned:</span>
                  <span>{format(shard.syphoned ?? 0)} / {format(shard.maxSyphon ?? 0)}</span>
                </div>
                <div>
                  <span class="opacity-60">Owned:</span>
                  <span>{format(shard.owned ?? 0)}</span>
                </div>
                {#if shard.abilityName}
                  <div>
                    <span class="opacity-60">Ability:</span>
                    <span>{shard.abilityName}</span>
                    {#if shard.abilityLevel != null || shard.abilityMaxLevel != null}
                      <span class="opacity-60">({shard.abilityLevel ?? 0}/{shard.abilityMaxLevel ?? 0})</span>
                    {/if}
                  </div>
                {/if}
                {#if familyText}
                  <div>
                    <span class="opacity-60">Family:</span>
                    <span>{familyText}</span>
                  </div>
                {/if}
                {#if shard.capturedTimestamp}
                  <div>
                    <span class="opacity-60">Captured:</span>
                    <span>
                      {formatDate(shard.capturedTimestamp, "dd MMMM yyyy 'at' HH:mm")}
                    </span>
                  </div>
                {/if}
              </div>
            </div>
            {#snippet tooltip()}
              <div class="font-skyblock-icons leading-snug font-semibold">
                {#each shard.lore ?? [] as lore, loreIndex (loreIndex)}
                  {@html renderLore(lore, loreIndex)}
                {/each}
              </div>
            {/snippet}
          </Chip>
        {/snippet}
      </SearchTabs>
    {/if}
  </div>
{/if}
