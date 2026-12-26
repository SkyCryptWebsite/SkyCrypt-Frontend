<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import type { LucideIcon } from "$types";
  import { Label } from "$ui/label";
  import { Separator } from "$ui/separator";
  import ShieldIcon from "@lucide/svelte/icons/shield";
  import ShirtIcon from "@lucide/svelte/icons/shirt";
  import SparklesIcon from "@lucide/svelte/icons/sparkles";
  import { formatDate, formatDistanceToNowStrict } from "date-fns";
  import { format } from "numerable";
  import EmptyStat from "#lib/components/EmptyStat.svelte";
  import { Item } from "#lib/components/item";
  import { Chip } from "#lib/components/misc";
  import { Section, SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat, Bonus } from "#lib/components/stats";
  import type { ArmorResult } from "#lib/shared/api/orval-generated";
  import { cn } from "#lib/shared/utils";

  const rift = $derived(getCombinedContext().current?.rift);

  const equipment = $derived(rift?.equipment);
  const armor = $derived(rift?.armor);
</script>

<Section id="Rift">
  {#if rift}
    <div class="contents space-y-4">
      <div class="rounded-xl border p-4">
        <AdditionStat text="Visits" data={format(rift.visits)} />
        {#if rift.motes}
          <AdditionStat text="Motes" data={format(rift.motes.purse)}>
            <div class="max-w-xs space-y-2">
              <div class="space-y-1">
                <Label class="gap-1">
                  Lifetime Motes:
                  <span class="font-bold">
                    {format(rift.motes.lifetime)}
                  </span>
                </Label>
                <p class="text-xs font-medium text-muted-foreground italic">Total Motes earned in Rift.</p>
              </div>
              <Separator />
              <div class="space-y-1">
                <Label class="gap-1">
                  Motes Orbs:
                  <span class="font-bold">
                    {rift.motes.orbs}
                  </span>
                </Label>
                <p class="text-xs font-medium text-muted-foreground italic">
                  Amount of Mote Orbs player has picked up inside of the Rift.
                </p>
              </div>
            </div>
          </AdditionStat>
        {/if}
        {#if rift.enigma}
          <AdditionStat
            text="Enigma Souls"
            data="{rift.enigma.souls} / {rift.enigma.totalSouls}"
            maxed={rift.enigma.souls === rift.enigma.totalSouls}>
            <div class="max-w-xs space-y-1">
              <Label class="gap-1">
                Progress:
                <span class="font-bold">
                  {(((rift.enigma.souls ?? 0) / (rift.enigma.totalSouls ?? 0)) * 100).toFixed(2)}%
                </span>
              </Label>
              <p class="text-xs font-medium text-muted-foreground italic">Percentage of Enigma Souls found.</p>
            </div>
          </AdditionStat>
        {/if}
        {#if rift.castle}
          <AdditionStat
            text="McGrubber's Burgers"
            data="{rift.castle.grubberStacks} / {rift.castle.maxBurgers}"
            maxed={rift.castle.grubberStacks === rift.castle.maxBurgers} />
        {/if}
      </div>
      {@render gear("Armor", armor?.stats, armor?.armor, ShirtIcon, "This player has no Rift armor equipped")}
      {@render gear(
        "Equipment",
        equipment?.stats,
        equipment?.equipment,
        ShieldIcon,
        "This player has no Rift equipment equipped"
      )}

      <div class="rounded-xl border p-4">
        <SectionSubtitle>Porhtals</SectionSubtitle>
        {#if rift.porhtal}
          <AdditionStat
            text="Porhtals Unlocked"
            data={rift.porhtal.porhtalsFound ?? 0}
            maxed={rift.porhtal.porhtalsFound === 7} />
          <ScrollAreaItems>
            {#each rift.porhtal.porhtals as porhtal, index (index)}
              <Chip
                image={{ src: porhtal.texture ?? "" }}
                class={cn("h-fit w-fit", { "opacity-50": !porhtal.unlocked })}>
                <div class="font-bold whitespace-nowrap">
                  <span class="opacity-60">{porhtal.name}</span>
                </div>
              </Chip>
            {/each}
          </ScrollAreaItems>
        {/if}
      </div>

      <div class="rounded-xl border p-4">
        <SectionSubtitle>Timecharms</SectionSubtitle>
        {#if rift.timecharms}
          <AdditionStat
            text="Timecharms Obtained"
            data={rift.timecharms.timecharmsFound ?? 0}
            maxed={rift.timecharms.timecharmsFound === 8} />
          <ScrollAreaItems>
            {#each rift.timecharms.timecharms as timecharm, index (index)}
              {const hasUnlocked = $derived(timecharm.unlocked)}

              <Chip
                image={{ src: timecharm.texture ?? "" }}
                class={cn("h-fit w-fit", { "opacity-50": !hasUnlocked }, "whitespace-nowrap")}
                tooltip={hasUnlocked ? tooltip : undefined}>
                <div class="font-bold whitespace-nowrap">
                  <span class="opacity-60">{timecharm.name}</span>
                  <div class="text-sm">
                    {#if hasUnlocked && timecharm.unlockedAt != null}
                      <span class="opacity-60">
                        Obtained
                        {formatDistanceToNowStrict(timecharm.unlockedAt, { addSuffix: true })}
                      </span>
                    {:else}
                      <span class="opacity-60">Not Obtained</span>
                    {/if}
                  </div>
                </div>
              </Chip>

              {#snippet tooltip()}
                <div class="text-sm font-bold">
                  <div>
                    <span class="opacity-85">Obtained:</span>
                    <span class="text-foreground">
                      {#if hasUnlocked && timecharm.unlockedAt != null}
                        {formatDate(timecharm.unlockedAt, "dd MMMM yyyy 'at' HH:mm")}
                      {/if}
                    </span>
                  </div>
                </div>
              {/snippet}
            {/each}
          </ScrollAreaItems>
        {/if}
      </div>
    </div>
  {:else}
    <EmptyStat
      title="No Data"
      description="This player doesn't have anything related to the Rift"
      icon={SparklesIcon} />
  {/if}
</Section>

{#snippet gear(
  title: string,
  stats: ArmorResult["stats"],
  pieces: ArmorResult["armor"],
  icon: LucideIcon,
  description: string
)}
  <div class="rounded-xl border p-4">
    <SectionSubtitle>{title}</SectionSubtitle>

    {#if stats}
      <Bonus {stats} />
    {/if}
    {#if pieces?.length}
      <ScrollAreaItems>
        {#each pieces.filter((piece) => piece.texture_path) as piece, index (index)}
          <Item {piece} />
        {/each}
      </ScrollAreaItems>
    {:else}
      <EmptyStat title="No {title}" {description} {icon} class="mt-2" />
    {/if}
  </div>
{/snippet}
