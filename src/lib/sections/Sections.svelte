<script lang="ts">
  import { getCombinedContext, getInternalState } from "$ctx";
  import { Spinner } from "$ui/spinner";
  import { Notice } from "#lib/components/notices";
  import { isDataSection } from "#lib/sections/constants";
  import type { SectionName } from "#lib/sections/types";
  import { titleCase } from "#lib/shared/helper";

  const internalState = getInternalState();
  const combinedCtx = getCombinedContext();

  const COMPONENTS = {
    Gear: () => import("#lib/sections/stats/Gear.svelte"),
    Accessories: () => import("#lib/sections/stats/Accessories.svelte"),
    Pets: () => import("#lib/sections/stats/Pets.svelte"),
    Inventory: () => import("#lib/sections/stats/Inventory.svelte"),
    Skills: () => import("#lib/sections/stats/SkillsSection.svelte"),
    Dungeons: () => import("#lib/sections/stats/Dungeons.svelte"),
    Slayer: () => import("#lib/sections/stats/Slayer.svelte"),
    Minions: () => import("#lib/sections/stats/Minions.svelte"),
    Bestiary: () => import("#lib/sections/stats/Bestiary.svelte"),
    Collections: () => import("#lib/sections/stats/Collections.svelte"),
    Crimson_Isle: () => import("#lib/sections/stats/CrimsonIsle.svelte"),
    Rift: () => import("#lib/sections/stats/Rift.svelte"),
    Misc: () => import("#lib/sections/stats/MiscSection.svelte"),
    Leaderboards: () => import("#lib/sections/stats/Leaderboards.svelte")
  } satisfies Record<SectionName, () => Promise<{ default: unknown }>>;
  // The template only imports it once the data has arrived.
  $effect.pre(() => void COMPONENTS[internalState.tabValue]().catch(() => {}));

  /** Chrome before 155 answers a failed import from its cache until the page reloads. */
  const retry = (sectionName: SectionName, reset: () => void) =>
    COMPONENTS[sectionName]().then(reset, () => (navigator.onLine ? location.reload() : reset()));
</script>

{#key internalState.tabValue}
  {const sectionName = internalState.tabValue}
  <div class="mt-4" data-section={sectionName}>
    {#if isDataSection(sectionName) && !combinedCtx.current && combinedCtx.error}
      {@render sectionError(sectionName, combinedCtx.error, () => combinedCtx.retry())}
    {:else if isDataSection(sectionName) && !combinedCtx.current}
      {@render loadingState(sectionName)}
    {:else}
      <svelte:boundary>
        {const { default: Component } = $derived(await COMPONENTS[sectionName]())}
        <Component />

        {#snippet pending()}
          {@render loadingState(sectionName)}
        {/snippet}

        {#snippet failed(err, reset)}
          {@render sectionError(sectionName, err, () => retry(sectionName, reset))}
        {/snippet}
      </svelte:boundary>
    {/if}
  </div>
{/key}

{#snippet loadingState(sectionName: SectionName)}
  <div class="rounded-xl border p-6">
    <div class="flex items-center gap-2">
      <Spinner />
      <span class="font-semibold">Loading {titleCase(sectionName)}</span>
    </div>
  </div>
{/snippet}

{#snippet sectionError(sectionName: SectionName, err: unknown, retry: () => void)}
  <Notice type="error" title="Failed to load {titleCase(sectionName)}" error={err} {retry} />
{/snippet}
