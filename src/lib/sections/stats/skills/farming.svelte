<script lang="ts">
  import { getCombinedContext, getProfileContext } from "$ctx";
  import CollapsibleCustomTrigger from "$src/lib/components/CollapsibleCustomTrigger.svelte";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import * as Avatar from "$ui/avatar";
  import * as Collapsible from "$ui/collapsible";
  import * as Item from "$ui/item";
  import { Label } from "$ui/label";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import { Chip } from "#lib/components/misc";
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat, SkillGear } from "#lib/components/stats";
  import Garden from "#lib/sections/stats/farming/garden.svelte";
  import { formatNumber } from "#lib/shared/helper";

  // As many as the backend has in CROPS.
  const CROP_COUNT = 13;
  const MEDALS = ["bronze", "silver", "gold", "platinum", "diamond"];

  const farming = $derived(getCombinedContext().current?.skills?.farming);
  const { username, profile_cute_name } = $derived(getProfileContext().current);
</script>

{#if farming}
  <div class="contents space-y-4">
    <Item.Root
      variant="outline"
      class="mx-auto w-fit rounded-full duration-150 ease-out interact:scale-95 [a]:transition-[scale,background-color] [a]:interact:bg-foreground/10">
      {#snippet child({ props })}
        <a
          href="https://eliteskyblock.com/@{username}/{profile_cute_name}?utm_source=SkyCrypt&utm_campaign=Farming"
          target="_blank"
          {...props}>
          <Item.Media>
            <Avatar.Root class="after:rounded-none after:border-none">
              <Avatar.Image src="https://eliteskyblock.com/favicon.webp" alt="Elite" class="rounded-none" />
              <Avatar.Fallback class="border bg-transparent">EL</Avatar.Fallback>
            </Avatar.Root>
          </Item.Media>
          <Item.Content>
            <Item.Title class="gap-1">
              For more in-depth Farming stats, check out
              <span class="inline-flex flex-nowrap items-start gap-0.5 text-primary underline">
                Elite <ExternalLinkIcon class="size-3" />
              </span>
            </Item.Title>
          </Item.Content>
        </a>
      {/snippet}
    </Item.Root>
    {#if farming.pelts || farming.contestsAttended || farming.uniqueGolds}
      <div class="rounded-xl border p-4">
        <div class="space-y-0.5">
          {#if farming.pelts}
            <AdditionStat text="Pelts" data={farming.pelts} />
          {/if}
          {#if farming.contestsAttended}
            <AdditionStat text="Contests Attended" data={farming.contestsAttended} />
          {/if}
          {#if farming.uniqueGolds}
            <AdditionStat text="Unique Golds" data={farming.uniqueGolds} maxed={farming.uniqueGolds >= CROP_COUNT} />
          {/if}
        </div>
      </div>
    {/if}

    {#if farming.medals}
      <div class="rounded-xl border p-4">
        <div class="space-y-0.5">
          {#each MEDALS as medal (medal)}
            {const medalData = $derived(farming.medals[medal])}
            {#if medalData?.total}
              <AdditionStat text={medal} data={medalData.total}>
                <div class="space-y-1">
                  {#each Object.entries(medalData) as [key, value], index (index)}
                    <Label class="gap-1 capitalize">
                      {key.replaceAll("_", " ")}:
                      <span class="font-bold">{value}</span>
                    </Label>
                  {/each}
                </div>
              </AdditionStat>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
    <div class="space-y-4 rounded-xl border p-4">
      <SectionSubtitle>Farming Gear</SectionSubtitle>
      <SkillGear gear={farming.gear} skill="farming" />
    </div>

    {const crops = $derived(Object.values(farming.contests ?? {}))}
    {#if crops.some((cropData) => cropData.amount)}
      <Collapsible.Root open={true} class="rounded-xl border p-2">
        <CollapsibleCustomTrigger>Farming Crops</CollapsibleCustomTrigger>
        <Collapsible.Content>
          <ScrollAreaItems>
            {#each crops as cropData, index (index)}
              <Chip image={{ src: cropData.texture ?? "" }}>
                <div class="flex flex-col gap-0.5 whitespace-nowrap">
                  <h4 class="text-lg font-semibold data-[maxed=true]:text-accent-2" data-maxed={cropData.maxed}>
                    {cropData.name}
                  </h4>
                  {#if cropData.collected != null}
                    <AdditionStat text="Personal Best" data={formatNumber(cropData.collected)} />
                  {/if}
                  {#if cropData.amount != null}
                    <AdditionStat text="Contests" data={cropData.amount} />
                  {/if}
                </div>
              </Chip>
            {/each}
          </ScrollAreaItems>
        </Collapsible.Content>
      </Collapsible.Root>
    {/if}
  </div>
{/if}

<Garden />
