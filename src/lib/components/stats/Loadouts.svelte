<script lang="ts">
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import * as Tabs from "$ui/tabs";
  import type { ResolvedLoadout } from "#lib/shared/api/orval-generated";
  import { tabCrossfade } from "#lib/shared/tab-crossfade";
  import LoadoutCard from "./LoadoutCard.svelte";

  type Props = {
    loadouts: ResolvedLoadout[];
  };

  let { loadouts }: Props = $props();

  const tabId = (loadout: ResolvedLoadout, index: number) => String(loadout.id ?? `loadout-${index}`);
  let tabValue = $derived(tabId(loadouts[0], 0));

  const [send, receive] = tabCrossfade();
</script>

<Tabs.Root bind:value={tabValue} class="w-full">
  <ScrollAreaItems orientation="horizontal" viewportClasses="[&>div>div]:pt-0 [&>div>div]:pb-4">
    <Tabs.List class="gap-2 bg-inherit">
      {#each loadouts as loadout, index (index)}
        {const isActive = $derived(tabValue === tabId(loadout, index))}

        <Tabs.Trigger
          value={tabId(loadout, index)}
          class="h-9 border border-border! data-active:bg-inherit dark:data-active:bg-inherit">
          <div class="relative z-10">
            {loadout.name}
          </div>
          {#if isActive}
            <div
              class="absolute inset-0 rounded-full bg-primary"
              in:send={{ key: "active-tab" }}
              out:receive={{ key: "active-tab" }}></div>
          {/if}
        </Tabs.Trigger>
      {/each}
    </Tabs.List>
  </ScrollAreaItems>
  {#each loadouts as loadout, index (index)}
    <Tabs.Content value={tabId(loadout, index)}>
      {#if tabValue === tabId(loadout, index)}
        <LoadoutCard {loadout} />
      {/if}
    </Tabs.Content>
  {/each}
</Tabs.Root>
