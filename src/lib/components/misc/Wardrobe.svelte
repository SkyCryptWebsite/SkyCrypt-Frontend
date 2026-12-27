<script lang="ts">
  import { armorSlots, equipmentSlots } from "#lib/components/item/EmptyItemSlot.svelte";
  import GearSlotColumn from "#lib/components/item/GearSlotColumn.svelte";
  import type { StrippedItem } from "#lib/shared/api/orval-generated";

  type Props = {
    wardrobeItems: StrippedItem[];
    kind?: "armor" | "equipment";
  };

  let { wardrobeItems, kind = "armor" }: Props = $props();

  const emptySlots = $derived(kind === "armor" ? armorSlots : equipmentSlots);
</script>

<GearSlotColumn items={wardrobeItems} {emptySlots} class="mt-2" />
