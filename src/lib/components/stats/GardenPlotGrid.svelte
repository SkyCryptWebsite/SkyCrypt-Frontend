<script lang="ts">
  import { getHoverContext, getInternalState } from "$ctx";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import SectionSubtitle from "$src/lib/components/sections/SectionSubtitle.svelte";
  import * as Avatar from "$ui/avatar";
  import * as Tooltip from "$ui/tooltip";
  import Image from "@lucide/svelte/icons/image";
  import { AdditionStat } from "#lib/components/stats";
  import { type PlotLayout } from "#lib/shared/api/orval-generated";
  import { removeFormatting, renderLore } from "#lib/shared/helper";
  import { animateObfuscatedText } from "#lib/shared/mc-text/obfuscated.svelte";

  let { plot }: { plot: PlotLayout | undefined } = $props();

  const isHover = getHoverContext();
  const internalState = getInternalState();

  const allMaxed = $derived(plot?.unlocked === plot?.total);
</script>

<div class="flex items-center gap-1 text-base font-semibold">
  <SectionSubtitle>Plots</SectionSubtitle>
  {#if allMaxed}
    <span class="text-accent-4">Max!</span>
  {:else}
    <span class="text-foreground/80">({plot?.unlocked} / {plot?.total} max)</span>
  {/if}
</div>

<div class="space-y-0.5">
  {#if plot?.unlocked != null && plot?.total != null}
    <AdditionStat text="Unlocked Plots" data={`${plot.unlocked}/${plot?.total}`} maxed={plot.unlocked === plot.total} />
  {/if}
  {#if plot?.barnSkin}
    <AdditionStat text="Barn Skin" data={plot.barnSkin} />
  {/if}
</div>
{#if plot}
  <ScrollAreaItems border={true} class="mt-4 w-full">
    <div class="@container-normal relative mx-auto">
      <div
        class="grid grid-cols-[repeat(5,minmax(1.875rem,4.875rem))] place-content-center gap-1 @md:gap-1.5 @xl:gap-2">
        {#each plot.layout as plotItem, index (index)}
          {#snippet tooltipContent()}
            {#if plotItem.display_name}
              <p {@attach animateObfuscatedText}>{@html renderLore(plotItem.display_name)}</p>
            {/if}
          {/snippet}

          <Tooltip.Root disableCloseOnTriggerClick={false}>
            <Tooltip.Trigger onclick={() => (internalState.content = tooltipContent)}>
              <Avatar.Root
                class="flex aspect-square size-auto h-auto w-14 items-center justify-center rounded-xl border bg-foreground/5 p-1 after:border-none">
                <Avatar.Image
                  src={plotItem.texture_path}
                  alt={removeFormatting(plotItem.display_name ?? "")}
                  class="h-auto w-14 select-none [image-rendering:pixelated]" />
                <Avatar.Fallback>
                  <Image class="size-full" />
                </Avatar.Fallback>
              </Avatar.Root>
            </Tooltip.Trigger>

            {#if isHover.current}
              <Tooltip.Content
                class="z-50 rounded-xl border glass bg-transparent p-4 text-sm glass-bg-popover performance:bg-popover"
                sideOffset={8}
                side="top"
                align="center"
                arrowClasses="hidden">
                {@render tooltipContent()}
              </Tooltip.Content>
            {/if}
          </Tooltip.Root>
        {/each}
      </div>
    </div>
  </ScrollAreaItems>
{/if}
