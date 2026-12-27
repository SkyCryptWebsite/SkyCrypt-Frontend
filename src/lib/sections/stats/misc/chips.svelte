<script lang="ts">
  import { getMobileContext } from "$ctx";
  import { Chip } from "#lib/components/misc";
  import ScrollAreaItems from "#lib/components/ScrollAreaItems.svelte";
  import { SectionSubtitle } from "#lib/components/sections";
  import type { Consumable, MiscOutput } from "#lib/shared/api/orval-generated";
  import { format } from "#lib/shared/helper";
  import { cn } from "#lib/shared/utils";

  let { misc }: { misc: MiscOutput } = $props();

  const isMobile = getMobileContext();
</script>

{#if misc.essence != null}
  {@render chips("Essence", misc.essence)}
{/if}

{#if misc.consumables != null}
  {@render chips("Consumables", misc.consumables)}
{/if}

{#snippet chips(title: string, data: Consumable[])}
  <div class="space-y-2 rounded-xl border p-4">
    <SectionSubtitle>{title}</SectionSubtitle>
    <ScrollAreaItems
      class="relative w-full"
      viewportClasses="max-h-160 pr-2"
      orientation={isMobile.current ? "horizontal" : "vertical"}>
      {#each data as item, index (index)}
        {const hasMaxed = $derived(item.maxAmount != null && item.amount === item.maxAmount)}
        <Chip image={{ src: item.texture ?? "" }} class={cn("h-fit w-fit", { "opacity-50": !item.amount })}>
          <div class="font-bold whitespace-nowrap">
            <span class={cn(hasMaxed ? "text-accent-2" : "opacity-60")}>{item.name}</span>
            <div class={cn("text-sm", hasMaxed ? "text-accent-4" : "text-foreground")}>
              <span class="opacity-60">Amount:</span>
              <span>{format(item.amount)}{#if item.maxAmount != null}/{item.maxAmount}{/if}</span>
            </div>
          </div>
        </Chip>
      {/each}
    </ScrollAreaItems>
  </div>
{/snippet}
