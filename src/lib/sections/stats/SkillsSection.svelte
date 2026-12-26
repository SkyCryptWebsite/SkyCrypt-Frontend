<script lang="ts" module>
  let selected = $state("");
</script>

<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import * as Tabs from "$ui/tabs";
  import CrosshairIcon from "@lucide/svelte/icons/crosshair";
  import FishIcon from "@lucide/svelte/icons/fish";
  import PickaxeIcon from "@lucide/svelte/icons/pickaxe";
  import SparklesIcon from "@lucide/svelte/icons/sparkles";
  import TreesIcon from "@lucide/svelte/icons/trees";
  import WheatIcon from "@lucide/svelte/icons/wheat";
  import { ScrollItems } from "#lib/components/misc";
  import { Section } from "#lib/components/sections";
  import { tabCrossfade } from "#lib/shared/tab-crossfade";
  import Enchanting from "./skills/enchanting.svelte";
  import Farming from "./skills/farming.svelte";
  import Fishing from "./skills/fishing.svelte";
  import Foraging from "./skills/foraging.svelte";
  import Hunting from "./skills/hunting.svelte";
  import Mining from "./skills/mining.svelte";

  const SKILL_TABS = [
    { name: "mining", component: Mining, icon: PickaxeIcon },
    { name: "foraging", component: Foraging, icon: TreesIcon },
    { name: "farming", component: Farming, icon: WheatIcon },
    { name: "fishing", component: Fishing, icon: FishIcon },
    { name: "enchanting", component: Enchanting, icon: SparklesIcon },
    { name: "hunting", component: Hunting, icon: CrosshairIcon }
  ] as const;

  const skills = $derived(getCombinedContext().current?.skills);
  const availableTabs = $derived(SKILL_TABS.filter((tab) => skills?.[tab.name]));
  const activeTab = $derived(availableTabs.find((tab) => tab.name === selected) ?? availableTabs[0]);

  const [send, receive] = tabCrossfade();
</script>

<Section id="Skills">
  {#if activeTab}
    <Tabs.Root bind:value={() => activeTab.name, (value) => (selected = value)} class="gap-4">
      <ScrollItems>
        <Tabs.List
          class="relative mx-auto flex h-auto! w-fit items-center justify-center gap-1 overflow-clip rounded-full border bg-transparent text-base">
          {#each availableTabs as tab (tab.name)}
            {const isActive = $derived(activeTab === tab)}
            <Tabs.Trigger
              value={tab.name}
              class="relative isolate h-auto px-4 py-2 font-semibold text-foreground data-[state=active]:bg-transparent!">
              {#if isActive}
                <div
                  class="absolute inset-0 rounded-full bg-primary/40"
                  in:send={{ key: "active-tab" }}
                  out:receive={{ key: "active-tab" }}></div>
              {/if}
              <div class="relative z-10 flex flex-col items-center justify-center text-base">
                <tab.icon class="size-6" />
                <span class="capitalize">{tab.name}</span>
              </div>
            </Tabs.Trigger>
          {/each}
        </Tabs.List>
      </ScrollItems>
      <div class="relative overflow-clip">
        <Tabs.Content value={activeTab.name}>
          <activeTab.component />
        </Tabs.Content>
      </div>
    </Tabs.Root>
  {/if}
</Section>
