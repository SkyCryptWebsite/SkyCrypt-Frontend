<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import { Label } from "$ui/label";
  import { Separator } from "$ui/separator";
  import AnvilIcon from "@lucide/svelte/icons/anvil";
  import CheckIcon from "@lucide/svelte/icons/check";
  import XIcon from "@lucide/svelte/icons/x";
  import { formatDate, formatDistanceToNowStrict } from "date-fns";
  import { format } from "numerable";
  import { Chip, ScrollItems } from "#lib/components/misc";
  import { SectionSubtitle } from "#lib/components/sections";
  import { AdditionStat, SkillGear } from "#lib/components/stats";
  import { cn } from "#lib/shared/utils";
  import SkillTree from "./skill-tree.svelte";

  const mining = $derived(getCombinedContext().current?.skills?.mining);
  const crystalStatusClass: Record<string, string> = { PLACED: "text-minecraft-e", FOUND: "text-minecraft-a" };
</script>

<div class="contents space-y-4">
  {#if mining}
    <div class="space-y-4 rounded-xl border p-4">
      <SectionSubtitle>Mining Gear</SectionSubtitle>
      <SkillGear gear={mining.gear} skill="mining" />
    </div>

    <div class="rounded-xl border p-4">
      <SectionSubtitle>Dwarven Mines & Crystal Hollows</SectionSubtitle>
      <div class="space-y-0.5">
        {#if mining.commissions}
          {#if mining.commissions.milestone}
            <AdditionStat
              text="Commissions Milestone"
              data={mining.commissions.milestone}
              maxed={mining.commissions.milestone === 6} />
          {/if}
          {#if mining.commissions.completions}
            <AdditionStat text="Commissions" data={mining.commissions.completions}>
              Commissions from achievements across profiles
            </AdditionStat>
          {/if}
        {/if}
        {#if mining.crystalHollows}
          {#if mining.crystalHollows.crystalHollowsLastAccess}
            {const passActive = $derived(
              mining.crystalHollows.crystalHollowsLastAccess > Date.now() - 5 * 60 * 60 * 1000
            )}
            <AdditionStat text="Crystal Hollows Pass" data={passActive ? "Purchased" : "Expired"}>
              <Label>
                Last purchased:
                {#if passActive}
                  {formatDistanceToNowStrict(mining.crystalHollows.crystalHollowsLastAccess, { addSuffix: true })}
                {:else}
                  {formatDate(mining.crystalHollows.crystalHollowsLastAccess, "dd MMMM yyyy 'at' HH:mm")}
                  ({formatDistanceToNowStrict(mining.crystalHollows.crystalHollowsLastAccess, { addSuffix: true })})
                {/if}
              </Label>
            </AdditionStat>
          {/if}

          <AdditionStat
            text="Crystal Nucleus"
            data={`Completed ${mining.crystalHollows.nucleusRuns} ${mining.crystalHollows.nucleusRuns !== 1 ? "times" : "time"}`}>
            {const placableCrystals = ["jade", "amber", "amethyst", "sapphire", "topaz"]}

            {#if mining.crystalHollows.progress}
              {#if mining.crystalHollows.progress.crystals}
                {const crystals = $derived(Object.entries(mining.crystalHollows.progress.crystals))}
                {@render crystalList(
                  "Crystals:",
                  crystals.filter(([name]) => placableCrystals.includes(name))
                )}
                <Separator />

                {@render crystalList(
                  "Other Crystals:",
                  crystals.filter(([name]) => !placableCrystals.includes(name))
                )}
              {/if}
              {#if mining.crystalHollows.progress.crystals && mining.crystalHollows.progress.parts}
                <Separator />
              {/if}

              {#if mining.crystalHollows.progress.parts}
                <Label class="font-bold">Precursor parts delivered:</Label>
                <ul>
                  {#each Object.entries(mining.crystalHollows.progress.parts) as [partName, partStatus], index (index)}
                    {const delivered = $derived(partStatus === "DELIVERED")}

                    <li
                      class={cn(
                        "-ml-0.5 flex flex-nowrap items-center-safe gap-1 capitalize",
                        delivered ? "text-minecraft-a" : "text-minecraft-c"
                      )}>
                      {#if delivered}
                        <CheckIcon class="size-3 text-foreground" />
                      {:else}
                        <XIcon class="size-3 text-foreground" />
                      {/if}
                      {partName}
                    </li>
                  {/each}
                </ul>
              {/if}
            {/if}
          </AdditionStat>
        {/if}
      </div>
    </div>

    <div class="rounded-xl border p-4">
      <SectionSubtitle>Heart of the Mountain</SectionSubtitle>
      <div class="space-y-0.5">
        {#if mining.level?.level != null}
          <AdditionStat text="Tier" data={mining.level.level} maxed={mining.level.level === mining.level.maxLevel} />
        {/if}
        {#if mining.tokens}
          <AdditionStat
            text="Tokens Of The Mountain"
            data={`${mining.tokens.spent}/${mining.tokens.total}`}
            maxed={mining.tokens.spent === mining.tokens.total} />
        {/if}
        {#if mining.peakOfTheMountain}
          <AdditionStat
            text="Peak Of The Mountain"
            data={`${mining.peakOfTheMountain.level}/${mining.peakOfTheMountain.max_level}`}
            maxed={mining.peakOfTheMountain.level === mining.peakOfTheMountain.max_level} />
        {/if}
        {#if mining.powder}
          {#each Object.keys(mining.powder) as key, index (index)}
            {const value = $derived(mining.powder[key as keyof typeof mining.powder])}
            {#if value}
              <AdditionStat text={`${key} Powder`} data={format((value.available ?? 0) + (value.spent ?? 0))}>
                <ul>
                  {#each Object.entries(value) as [type, amount], index (index)}
                    {#if amount != null}
                      <li class="capitalize">
                        {type}:
                        <span class="font-bold">
                          {format(amount)}
                        </span>
                      </li>
                    {/if}
                  {/each}
                </ul>
              </AdditionStat>
            {/if}
          {/each}
        {/if}
        {#if mining.selectedPickaxeAbility}
          <AdditionStat text="Pickaxe Ability" data={mining.selectedPickaxeAbility} />
        {/if}
      </div>
    </div>

    {#if mining.hotm && mining.hotm.length > 0}
      <SkillTree items={mining.hotm} />
    {/if}

    {#if mining.glaciteTunnels}
      <div class="rounded-xl border p-4">
        <SectionSubtitle>Glacite Tunnels</SectionSubtitle>
        <div class="space-y-2">
          {#if mining.glaciteTunnels.mineshaftsEntered != null}
            <AdditionStat text="Mineshafts Entered" data={mining.glaciteTunnels.mineshaftsEntered} />
          {/if}
          <Separator />
          <div class="my-2 space-y-2">
            <SectionSubtitle>Fossils</SectionSubtitle>
            <div class="flex flex-col flex-wrap gap-4">
              {#if mining.glaciteTunnels.fossils}
                <AdditionStat
                  text="Fossils Found"
                  data={mining.glaciteTunnels.fossils.found ?? 0}
                  maxed={mining.glaciteTunnels.fossils.found === mining.glaciteTunnels.fossils.max} />

                <ScrollItems>
                  {#each mining.glaciteTunnels.fossils.fossils as fossil, index (index)}
                    <Chip
                      image={{ src: fossil.texture_path ?? "" }}
                      class={cn("h-fit w-fit", { "opacity-50": !fossil.found })}>
                      <div class="font-bold whitespace-nowrap">
                        {fossil.name}
                      </div>
                      {#snippet tooltip()}
                        <div class="text-sm">
                          <span class="text-foreground">{fossil.found ? "Found" : "Not Found"}</span>
                        </div>
                      {/snippet}
                    </Chip>
                  {/each}
                </ScrollItems>
              {/if}
            </div>
          </div>
          <Separator />
          <div class="my-2 space-y-2">
            <SectionSubtitle>Corpses</SectionSubtitle>
            <div class="flex flex-col flex-wrap gap-4">
              {#if mining.glaciteTunnels.corpses}
                <AdditionStat
                  text="Corpses Found"
                  data={mining.glaciteTunnels.corpses.found ?? ""}
                  maxed={mining.glaciteTunnels.corpses.found === mining.glaciteTunnels.corpses.max} />

                <ScrollItems>
                  {#each mining.glaciteTunnels.corpses.corpses as corpse, index (index)}
                    <Chip
                      image={{ src: corpse.texture_path ?? "" }}
                      class={cn("h-fit w-fit", { "opacity-50": !corpse.amount })}>
                      <div class="font-bold whitespace-nowrap">
                        <span class="opacity-60">{corpse.name}</span>
                        <div class="text-sm">
                          <span class="opacity-60">Amount:</span>
                          <span class="text-foreground">{format(corpse.amount)}</span>
                        </div>
                      </div>
                    </Chip>
                  {/each}
                </ScrollItems>
              {/if}
            </div>
          </div>
        </div>
      </div>
    {/if}

    {#if mining.forge}
      <div class="rounded-xl border p-4">
        <SectionSubtitle>Forge</SectionSubtitle>
        <div class="mt-2 space-y-2">
          {#if mining.forge.length === 0}
            <EmptyStat title="Forge" description="No items currently forging" icon={AnvilIcon} />
          {/if}
          {#each mining.forge as item, index (index)}
            {#if item.endingTime != null}
              {const ended = $derived(item.endingTime < Date.now())}
              <AdditionStat
                text="Slot {item.slot}"
                data="{item.name} - {ended
                  ? 'ended'
                  : `ends ${formatDistanceToNowStrict(item.endingTime, { addSuffix: true })}`}">
                {formatDate(item.endingTime, "dd MMMM yyyy 'at' HH:mm")}
              </AdditionStat>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
  {/if}
</div>

{#snippet crystalList(title: string, crystals: [string, string][])}
  <Label class="font-bold">{title}</Label>
  <ul class="list-inside list-disc">
    {#each crystals as [name, status] (name)}
      <li class="relative capitalize">
        <span class="absolute inset-0 left-3 capitalize">
          {name}:
          <span class={["font-bold capitalize", crystalStatusClass[status] ?? "text-minecraft-c"]}>
            {status.replace("_", " ").toLowerCase()}
          </span>
        </span>
      </li>
    {/each}
  </ul>
{/snippet}
