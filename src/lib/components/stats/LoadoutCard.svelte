<script lang="ts">
  import { getAllStatsContext } from "$ctx";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import * as Item from "$ui/item";
  import { Separator } from "$ui/separator";
  import EmptyItemSlot, { armorSlots, equipmentSlots } from "#lib/components/item/EmptyItemSlot.svelte";
  import GearSlotColumn from "#lib/components/item/GearSlotColumn.svelte";
  import SkyblockItem from "#lib/components/item/Item.svelte";
  import type { ResolvedLoadout } from "#lib/shared/api/orval-generated";
  import { titleCase } from "#lib/shared/helper";
  import { cn } from "#lib/shared/utils";

  const tuningStatAliases = {
    attack_speed: "bonus_attack_speed",
    walk_speed: "speed"
  } as const;

  let { loadout }: { loadout: ResolvedLoadout } = $props();
  const allStats = $derived(getAllStatsContext().current);

  const tuningPoints = $derived(Object.entries(loadout.accessories?.tuningPoints ?? {}));
  const powerStone = $derived(loadout.accessories?.powerStone ? titleCase(loadout.accessories.powerStone) : "None");
  function selectedSlot(value: number | undefined): string {
    return value ? value.toString() : "None";
  }

  function tuningStat(stat: string) {
    const resolvedStat = tuningStatAliases[stat as keyof typeof tuningStatAliases] ?? stat;
    return allStats.find((s) => s.id === resolvedStat);
  }

  const overview = $derived([
    {
      label: "Power",
      value: powerStone,
      // Dev Note: Overbloom Icon
      icon: "",
      color: "text-minecraft-b"
    },
    {
      label: "HotM",
      value: selectedSlot(loadout.miningCoreSelectedSlot),
      // Dev Note: Mining Fortune/Pickaxe Icon
      icon: "",
      color: "text-minecraft-6"
    },
    {
      label: "HotF",
      value: selectedSlot(loadout.foragingCoreSelectedSlot),
      // Dev Note: Foraging Fortune/axe Icon
      icon: "",
      color: "text-minecraft-2"
    }
  ]);
</script>

<div data-slot="loadout-card" class="w-full max-w-4xl space-y-4 overflow-clip rounded-xl border bg-background/20 p-4">
  <ScrollAreaItems orientation="horizontal">
    <div class="flex flex-col items-start gap-4 overflow-x-auto md:mx-auto md:w-fit md:flex-row">
      <GearSlotColumn label="Armor" items={loadout.armor ?? []} emptySlots={armorSlots} slotContainerClass="flex-row" />
      <Separator orientation="vertical" class="hidden h-25 md:block" />
      <GearSlotColumn
        label="Equip."
        items={loadout.equipment ?? []}
        emptySlots={equipmentSlots}
        slotContainerClass="flex-row" />
      <Separator orientation="vertical" class="hidden h-25 md:block" />
      <div class="flex shrink-0 flex-col gap-2">
        <span class="text-center text-xs font-semibold tracking-wide text-muted-foreground">Pet</span>
        {#if loadout.pet?.display_name}
          <SkyblockItem piece={loadout.pet} />
        {:else}
          <EmptyItemSlot slot="pet" />
        {/if}
      </div>
    </div>
  </ScrollAreaItems>

  <Separator />

  <div class="flex flex-wrap items-center gap-2">
    {#each overview as { label, value, icon, color } (label)}
      <Item.Root variant="outline" class="w-fit">
        <Item.Media variant="icon" class={cn("font-skyblock-icons", color)}>{icon}</Item.Media>
        <Item.Content>
          <Item.Title class={cn("text-sm", color)}>{label}</Item.Title>
          <Item.Description>{value}</Item.Description>
        </Item.Content>
      </Item.Root>
    {/each}
  </div>

  <Separator />

  <div class="space-y-2">
    <div class="text-xs font-semibold tracking-wide text-muted-foreground">Tuning Points</div>
    {#if tuningPoints.length > 0}
      <dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {#each tuningPoints as [stat, amount] (stat)}
          {const statData = $derived(tuningStat(stat))}
          <div class="flex items-baseline justify-between gap-2 tabular-nums">
            <dt
              class={cn(
                "flex items-center gap-1",
                statData?.color ? `text-minecraft-${statData.color}` : "text-muted-foreground"
              )}>
              {#if statData}
                <span class="font-skyblock-icons">{statData.symbol}</span>
                {statData.nameTiny}
              {:else}
                {titleCase(stat)}
              {/if}
            </dt>
            <dd class="font-medium">+{amount}{statData?.suffix ?? ""}</dd>
          </div>
        {/each}
      </dl>
    {:else}
      <p class="text-sm text-muted-foreground">None</p>
    {/if}
  </div>
</div>
