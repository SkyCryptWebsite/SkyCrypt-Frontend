<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import { Chip } from "#lib/components/misc";
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat, SkillGear } from "#lib/components/stats";
  import { format } from "#lib/shared/helper";
  import { cn } from "#lib/shared/utils";
  import SkillTree from "./skill-tree.svelte";

  const foraging = $derived(getCombinedContext().current?.skills?.foraging);
</script>

{#if foraging}
  <div class="contents space-y-4">
    <div class="space-y-0.5 rounded-xl border p-4">
      {#if foraging.whispers}
        <AdditionStat
          text="Whispers"
          data={format((foraging.whispers.available ?? 0) + (foraging.whispers.spent ?? 0))}>
          <ul>
            {#each Object.entries(foraging.whispers) as [type, amount], index (index)}
              {#if amount != null}
                <li class="capitalize">
                  {type}:
                  <span class="font-bold">{format(amount)}</span>
                </li>
              {/if}
            {/each}
          </ul>
        </AdditionStat>
      {/if}
      {#if foraging.hinaChapter}
        <AdditionStat
          text="Hina's Chapters"
          data="{foraging.hinaChapter.tier}/{foraging.hinaChapter.maxTier}"
          maxed={foraging.hinaChapter.tier === foraging.hinaChapter.maxTier} />
      {/if}
      {#if foraging.fishFamily}
        <AdditionStat
          text="Fish Family"
          data="{foraging.fishFamily.collected}/{foraging.fishFamily.total}"
          maxed={(foraging.fishFamily.collected ?? 0) >= (foraging.fishFamily.total ?? 0)} />
      {/if}
    </div>
    <div class="rounded-xl border p-4">
      <SectionSubtitle>Tree Gifts</SectionSubtitle>
      {#if foraging.treeGift}
        <ScrollAreaItems>
          {#each Object.entries(foraging.treeGift) as [name, data], index (index)}
            {const hasMaxed = $derived(data.milestone === data.maxMilestone)}
            <Chip class={cn("h-fit w-fit", { "opacity-50": !data.milestone })} image={{ src: data.texture ?? "" }}>
              <div class={["font-bold whitespace-nowrap", hasMaxed && "text-accent-4"]}>
                <span class="capitalize">
                  {name.replaceAll("_", " ").toLowerCase()}
                </span>
                <div class="text-sm">
                  <span>Level:</span>
                  <span>{format(data.milestone)}</span>
                </div>
              </div>
            </Chip>
          {/each}
        </ScrollAreaItems>
      {/if}
    </div>

    <div class="space-y-4 rounded-xl border p-4">
      <SectionSubtitle>Foraging Gear</SectionSubtitle>
      <SkillGear gear={foraging.gear} skill="foraging" />
    </div>

    <div class="rounded-xl border p-4">
      <SectionSubtitle>Heart of the Forest</SectionSubtitle>
      <div class="space-y-0.5">
        {#if foraging.level?.level != null}
          <AdditionStat
            text="Tier"
            data={foraging.level.level}
            maxed={foraging.level.level === foraging.level.maxLevel} />
        {/if}
        {#if foraging.tokens}
          <AdditionStat
            text="Tokens Of The Forest"
            data={`${foraging.tokens.spent}/${foraging.tokens.total}`}
            maxed={foraging.tokens.spent === foraging.tokens.total} />
        {/if}
        {#if foraging.cotf}
          <AdditionStat
            text="Center Of The Forest"
            data={`${foraging.cotf.level}/${foraging.cotf.maxLevel}`}
            maxed={foraging.cotf.level === foraging.cotf.maxLevel} />
        {/if}
        {#if foraging.selectedAxeAbility}
          <AdditionStat text="Axe Ability" data={foraging.selectedAxeAbility} />
        {/if}
      </div>
    </div>

    {#if foraging.hotf && foraging.hotf.length > 0}
      <SkillTree items={foraging.hotf} />
    {/if}
  </div>
{/if}
