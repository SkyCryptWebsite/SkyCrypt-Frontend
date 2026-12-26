<script lang="ts">
  import { cubicOut } from "svelte/easing";
  import { fade } from "svelte/transition";
  import { Item } from "#lib/components/item";
  import ScrollAreaItems from "#lib/components/ScrollAreaItems.svelte";
  import type { ProcessedItem } from "#lib/shared/api/orval-generated";

  let { items }: { items: ProcessedItem[] } = $props();
</script>

<ScrollAreaItems border={true} class="w-full">
  <div class="relative mx-auto">
    <div class="grid grid-cols-[repeat(9,minmax(1.875rem,4.875rem))] place-content-center gap-1 @md:gap-1.5 @xl:gap-2">
      {#each items as item, index (index)}
        <div
          class="flex aspect-square items-center justify-center rounded-xl border bg-foreground/5"
          in:fade|global={{ duration: 300, delay: 5 * (index + 1), easing: cubicOut }}>
          {#if item.display_name}
            <Item piece={item} isInventory={true} />
          {/if}
        </div>
      {/each}
    </div>
  </div>
</ScrollAreaItems>
