<script lang="ts">
  import { Notice } from "$components/notices";
  import { getMobileContext, getProfileContext } from "$ctx";
  import * as Avatar from "$ui/avatar";
  import { ScrollArea } from "$ui/scroll-area";
  import { Separator } from "$ui/separator";
  import { Spinner } from "$ui/spinner";
  import Image from "@lucide/svelte/icons/image";
  import { Tabs } from "bits-ui";
  import { InventoryGrid, InventorySearch, Item } from "#lib/components/item";
  import { ScrollItems } from "#lib/components/misc";
  import { Section } from "#lib/components/sections";
  import { type Inventory, type StrippedItem } from "#lib/shared/api/orval-generated";
  import { getProfileInventory } from "#lib/shared/api/skycrypt-api.remote";
  import { renderLore } from "#lib/shared/helper";
  import { animateObfuscatedText } from "#lib/shared/mc-text/obfuscated.svelte";
  import { tabCrossfade } from "#lib/shared/tab-crossfade";
  import { cn } from "#lib/shared/utils";

  const isMobile = getMobileContext();

  let openTab = $state<string>("");
  let searchValue = $state<string>();

  const profile = $derived(getProfileContext().current);
  const profileId = $derived(profile.profile_id);
  const uuid = $derived(profile.uuid);
  const tabsOrientation = $derived(isMobile.current ? "horizontal" : "vertical");

  const [send, receive] = tabCrossfade();
</script>

<Section id="Inventory" class="min-h-150">
  <svelte:boundary>
    {const inventories = $derived<Inventory[]>(uuid && profileId ? await getProfileInventory({ uuid, profileId }) : [])}
    {const currentInventory = $derived(inventories.find((inventory) => inventory.name === openTab) ?? inventories[0])}
    {const selectedTabName = $derived(currentInventory?.name ?? "")}
    {#snippet pending()}
      <div class="flex items-center-safe gap-1 rounded-xl border p-4">
        <Spinner />
        <span>Loading Inventory Data</span>
      </div>
    {/snippet}
    {#snippet failed(err, reset)}
      <Notice type="error" title="Failed to load inventory data" error={err} retry={reset} />
    {/snippet}
    {#if currentInventory}
      <Tabs.Root
        bind:value={() => selectedTabName, (value) => (openTab = value)}
        class="group/tabs relative mb-0 flex flex-col rounded-xl border md:flex-row"
        orientation={tabsOrientation}>
        {#if isMobile.current}
          <ScrollItems>
            <Tabs.List
              class="relative mx-auto flex h-auto! w-fit items-center justify-center gap-1 overflow-clip rounded-xl bg-transparent p-2 text-base">
              {@render inventoryTabItems(inventories, selectedTabName)}
            </Tabs.List>
          </ScrollItems>
          <Separator orientation="horizontal" />
        {:else}
          <div class="relative flex h-fit w-full md:sticky md:top-1/4 md:w-fit">
            <Tabs.List class="h-fit rounded-xl bg-transparent">
              <ScrollArea
                class="h-144"
                orientation="vertical"
                type="auto"
                viewportClasses="scroll-fade-y rounded-xl rounded-br-none scroll-fade-36">
                <div class="flex flex-col gap-3 px-4 py-4">
                  {@render inventoryTabItems(inventories, selectedTabName)}
                </div>
              </ScrollArea>
            </Tabs.List>
            <Separator orientation="vertical" class="h-144" />
          </div>
        {/if}

        <Tabs.Content class="mx-auto w-full p-2 sm:my-4 sm:p-0 sm:py-4 md:my-0 md:px-4" value={selectedTabName}>
          {#if selectedTabName === "Search"}
            {#if uuid && profileId}
              <InventorySearch bind:search={searchValue} {uuid} {profileId} {itemSnippet} />
            {/if}
          {:else if ["Backpack", "Museum", "Sacks"].includes(selectedTabName)}
            {#key selectedTabName}
              {@render multipleInventorySection(currentInventory.items ?? [], currentInventory)}
            {/key}
          {:else}
            <InventoryGrid
              inventoryId={selectedTabName}
              gap={currentInventory.separatorAfter ?? 45}
              {itemSnippet}
              items={currentInventory.items ?? []} />
          {/if}
        </Tabs.Content>
      </Tabs.Root>
    {/if}
  </svelte:boundary>
</Section>

{#snippet inventoryTabItems(inventories: Inventory[], selectedTabName: string)}
  {#each inventories as tabItem (tabItem.name)}
    <Tabs.Trigger
      value={tabItem.name || ""}
      class={cn(
        "relative isolate flex items-center-safe gap-2 p-2 whitespace-nowrap capitalize",
        !isMobile.current && "group-data-vertical/tabs:rounded-full"
      )}>
      {#if selectedTabName === tabItem.name}
        <div
          class="absolute inset-0 rounded-full bg-primary opacity-40"
          in:send={{ key: "active-tab" }}
          out:receive={{ key: "active-tab" }}></div>
      {/if}
      <Avatar.Root class="size-8 after:rounded-none after:border-none">
        <Avatar.Image loading="lazy" src={tabItem.texture} alt="" class="size-8 rounded-none object-contain" />
        <Avatar.Fallback class="bg-transparent">
          <Image class="size-8" />
        </Avatar.Fallback>
      </Avatar.Root>
      {tabItem.name}
    </Tabs.Trigger>
  {/each}
{/snippet}

{#snippet itemSnippet(item: StrippedItem)}
  <Item piece={item} isInventory={true} showRecombobulated={false} showCount={true} />
{/snippet}

{#snippet multipleInventorySection(items: StrippedItem[], currentInventory: Inventory)}
  {let openContainer = $state("")}
  <Tabs.Root bind:value={openContainer}>
    <Tabs.List
      class="grid grid-cols-[repeat(9,minmax(1.875rem,4.875rem))] place-content-center gap-1 @md:gap-1.5 @xl:gap-2">
      {#each items as item, index (index)}
        {#if item.texture_path}
          <Tabs.Trigger value={index.toString()} class="group">
            {#snippet child({ props })}
              <div {...props}>
                <div
                  class="relative flex aspect-square items-center justify-center overflow-clip rounded-xl border group-data-[state=active]:bg-foreground/10 group-data-[state=inactive]:bg-foreground/5">
                  {@render itemSnippet(item)}
                </div>
              </div>
            {/snippet}
          </Tabs.Trigger>
        {:else}
          <div class="aspect-square rounded-xl border bg-foreground/5"></div>
        {/if}
      {/each}
    </Tabs.List>

    {#each items as item, index (index)}
      <Tabs.Content value={index.toString()}>
        {#if openContainer === index.toString()}
          <div class="grid place-content-center gap-1 @md:gap-1.5 @xl:gap-2" {@attach animateObfuscatedText}>
            <div class="my-4 rounded-xl border bg-background/50 p-4">
              {#each item.lore as lore, index (index)}
                {@html renderLore(lore)}
              {/each}
            </div>
          </div>
          <div class="mx-auto grid max-w-191.5 gap-1 @md:gap-1.5 @xl:gap-2">
            <Separator class="my-4" />
            {#if item.containsItems?.length}
              <InventoryGrid
                inventoryId={currentInventory.name ?? ""}
                gap={54}
                {itemSnippet}
                items={item.containsItems} />
            {/if}
          </div>
        {/if}
      </Tabs.Content>
    {/each}
  </Tabs.Root>
{/snippet}
