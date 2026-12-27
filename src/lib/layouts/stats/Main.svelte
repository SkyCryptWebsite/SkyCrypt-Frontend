<script lang="ts">
  import {
    CombinedContext,
    type CombinedQuery,
    type Enchantments,
    getHoverContext,
    getInternalState,
    getPreferences,
    getRecentSearches,
    setAllStatsContext,
    setCombinedContext,
    setEnchantmentsContext,
    setProfileContext,
    Source
  } from "$ctx";
  import * as Dialog from "$ui/dialog";
  import * as Drawer from "$ui/drawer";
  import { untrack } from "svelte";
  import ContentAd from "#lib/components/ads/ContentAd.svelte";
  import { ContainedItemsGrid, ItemContent } from "#lib/components/item";
  import { Navbar } from "#lib/components/misc";
  import { CachedNotice } from "#lib/components/notices";
  import TooltipSetup from "#lib/components/tooltip/TooltipSetup.svelte";
  import AdditionalStats from "#lib/layouts/stats/AdditionalStats.svelte";
  import PlayerProfile from "#lib/layouts/stats/PlayerProfile.svelte";
  import Skills from "#lib/layouts/stats/Skills.svelte";
  import Stats from "#lib/layouts/stats/Stats.svelte";
  import Sections from "#lib/sections/Sections.svelte";
  import type { StatData, StatsOutput, StrippedItem } from "#lib/shared/api/orval-generated";
  import { removeFormatting } from "#lib/shared/helper";

  const {
    data: ctx,
    allStats,
    combined,
    enchantments
  }: {
    data: StatsOutput & { staleSince?: string | null };
    allStats: StatData[];
    combined: CombinedQuery | null;
    enchantments: Enchantments;
  } = $props();

  const isHover = getHoverContext();
  const preferences = getPreferences();
  const recentSearches = getRecentSearches();
  const internalState = getInternalState();

  setProfileContext(new Source(() => ctx));
  setAllStatsContext(new Source(() => allStats));
  setEnchantmentsContext(new Source(() => enchantments));
  setCombinedContext(new CombinedContext(() => combined));
  $effect.pre(() => {
    const { username, uuid } = ctx;
    if (!username || !uuid) return;

    untrack(() => {
      recentSearches.current = recentSearches.current.map((search) =>
        search.ign.toLowerCase() === username.toLowerCase() ? { ...search, ign: username, uuid } : search
      );
    });
  });

  const itemName = (item: StrippedItem | undefined) => removeFormatting(item?.display_name ?? "");

  function setContainedItemsOpen(open: boolean) {
    if (!open) internalState.itemContentSpecial = undefined;
  }
</script>

<div
  class="fixed top-12 right-0 min-h-dvh w-full @[75rem]/parent:w-[calc(100%-var(--skin-size)*1%)] dark:bg-background/50"></div>
<main data-vaul-drawer-wrapper class="@container relative mx-auto">
  <div class="space-y-5 p-4 @[75rem]/parent:p-8">
    <PlayerProfile />
    {#if ctx.staleSince}
      <CachedNotice since={ctx.staleSince} />
    {/if}
    <Skills />
    <Stats />
    <AdditionalStats />
    <ContentAd id="skycrypt-stats-content" />
  </div>

  <Navbar>
    <Sections />
  </Navbar>
</main>

{#if isHover.current}
  <Dialog.Root bind:open={internalState.showItem}>
    <Dialog.Content
      class="flex max-h-[calc(96%-3rem)]! w-auto max-w-[calc(100%-2.5rem)]! flex-col gap-0 overflow-hidden glass p-0 font-skyblock-icons select-text glass-bg-popover data-[mctooltip=true]:rounded-sm data-[mctooltip=true]:ring-0 *:data-[slot='dialog-close']:hidden"
      data-mctooltip={preferences.mctooltip}>
      <Dialog.Title class="sr-only">{itemName(internalState.itemContent)}</Dialog.Title>
      <ItemContent piece={internalState.itemContent!} />
    </Dialog.Content>
  </Dialog.Root>
  <Dialog.Root bind:open={() => internalState.itemContentSpecial !== undefined, setContainedItemsOpen}>
    <Dialog.Content
      class="flex max-h-[calc(96%-3rem)]! w-auto max-w-[calc(100%-2.5rem)]! flex-col overflow-hidden glass p-0 font-skyblock-icons select-text glass-bg-popover *:data-[slot='dialog-close']:hidden">
      <Dialog.Title class="sr-only">{itemName(internalState.itemContentSpecial)}</Dialog.Title>
      {#if internalState.itemContentSpecial?.containsItems}
        <ContainedItemsGrid
          items={internalState.itemContentSpecial.containsItems}
          onclose={() => (internalState.itemContentSpecial = undefined)} />
      {/if}
    </Dialog.Content>
  </Dialog.Root>
{:else}
  <Drawer.Root bind:open={internalState.showItem} setBackgroundColorOnScale={false}>
    <Drawer.Content class="p-2 before:glass before:p-0 before:glass-bg-popover [&>div:first-child]:hidden!">
      <Drawer.Title class="sr-only">{itemName(internalState.itemContent)}</Drawer.Title>
      <ItemContent piece={internalState.itemContent!} isDrawer={true} />
    </Drawer.Content>
  </Drawer.Root>
  <Drawer.Root
    bind:open={() => internalState.itemContentSpecial !== undefined, setContainedItemsOpen}
    shouldScaleBackground={false}>
    <Drawer.Content class="before:glass before:glass-bg-popover [&>div:first-child]:my-4">
      <Drawer.Title class="sr-only">{itemName(internalState.itemContentSpecial)}</Drawer.Title>
      {#if internalState.itemContentSpecial?.containsItems}
        <ContainedItemsGrid
          items={internalState.itemContentSpecial.containsItems}
          onclose={() => (internalState.itemContentSpecial = undefined)} />
      {/if}
    </Drawer.Content>
  </Drawer.Root>
{/if}

<!-- Inside Main so tooltip item content can read the stats contexts (e.g. enchantments) -->
<TooltipSetup />

{#if preferences.showGlint}
  <svg xmlns="http://www.w3.org/2000/svg" height="0" width="0" class="fixed">
    <filter id="enchanted-glint">
      <feImage href="/img/enchanted-glint.avif" preserveAspectRatio="none" result="IMAGE"></feImage>
      <feBlend in="IMAGE" in2="SourceGraphic" mode="screen" result="BLEND"></feBlend>
      <feComposite operator="in" in="BLEND" in2="SourceGraphic"></feComposite>
    </filter>
  </svg>
{/if}
