<script lang="ts">
  import { browser } from "$app/env";
  import { afterNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { getInternalState, getPreferences } from "$ctx";
  import { Pane, PaneGroup, PaneResizer } from "paneforge";
  import { untrack } from "svelte";
  import { SEO } from "#lib/components/misc";
  import { isAppError, Notice } from "#lib/components/notices";
  import Main from "#lib/layouts/stats/Main.svelte";
  import SkinColumn from "#lib/layouts/stats/SkinColumn.svelte";
  import StatsSkeleton from "#lib/layouts/stats/StatsSkeleton.svelte";
  import { isDataSection } from "#lib/sections/constants";
  import type { SectionName } from "#lib/sections/types";
  import type { StatsOutput } from "#lib/shared/api/orval-generated";
  import {
    getAllStats,
    getProfileNetworth,
    getProfileSection,
    getProfileStats,
    getSavedProfileStats,
    getSelectedProfileStats,
    listEnchantments
  } from "#lib/shared/api/skycrypt-api.remote";
  import { getProfileEmoji } from "#lib/shared/profile-emoji.remote";
  import { type PageServerData } from "./$types";

  const { data }: { data: PageServerData } = $props();

  const preferences = getPreferences();
  const internalState = getInternalState();
  const ign = $derived(page.params.ign || "");
  const profileId = $derived(page.params.profile);
  const routeKey = $derived(`${ign}/${profileId || ""}`);
  // On the server, prerendered queries fetch this site's own public URL.
  const allStats = browser ? getAllStats(__PRERENDER_VERSION__) : null;
  const enchantments = browser ? listEnchantments(__PRERENDER_VERSION__) : null;
  let paneGroup = $state<PaneGroup>();
  const skinSize = $derived(paneGroup?.getLayout()[0]);
  const profileViewPromise = $derived(loadProfileView(ign, profileId, data.statsLoaded));

  function currentStats(uuid: string, profileId: string | undefined) {
    return profileId ? getProfileStats({ uuid, profileId }) : getSelectedProfileStats({ uuid });
  }

  async function loadProfileView(uuid: string, requestedProfileId: string | undefined, inHTML: boolean) {
    const current = browser ? start(currentStats(uuid, requestedProfileId)) : null;
    // Reading `current` here swaps out the saved stats once it loads; if it fails, they stay.
    const stats =
      current && !inHTML
        ? current
        : (current?.current ?? getSavedProfileStats({ uuid, profileId: requestedProfileId }));
    // Without a profile in the URL, only the stats say which one is selected.
    let sections = requestedProfileId ? openSections({ uuid, profileId: requestedProfileId }) : null;
    const profile = await stats;
    if (browser && profile.uuid) {
      // A query first read while hydrating is requested several times.
      start(getProfileEmoji(profile.uuid));
      if (profile.profile_id) {
        const args = { uuid: profile.uuid, profileId: profile.profile_id };
        start(getProfileNetworth(args));
        sections ??= openSections(args);
      }
    }

    return { profile, sections };
  }

  function openSections(args: { uuid: string; profileId: string }) {
    if (!browser) return null;
    // Kit drops a query nothing holds on to, so a reopened tab would load again.
    const opened: Partial<Record<SectionName, ReturnType<typeof getProfileSection>>> = {};
    const sections = (section: SectionName) =>
      isDataSection(section) ? (opened[section] ??= getProfileSection({ ...args, section })) : null;
    const open = untrack(() => sections(internalState.tabValue));
    if (open) start(open);
    return sections;
  }

  /** A query only starts once something reads it. */
  function start<T extends PromiseLike<unknown>>(query: T) {
    untrack(() => query.then(undefined, () => {}));
    return query;
  }

  function rewriteURL(profile: StatsOutput) {
    const { username, profile_cute_name } = profile;
    if (!username) return;

    const wanted = resolve("/stats/[ign=ign]/[[profile=profile]]", {
      ign: username,
      profile: profile_cute_name || ""
    });

    if (page.url.pathname !== wanted) {
      goto(wanted, { shallow: true, replace: true, state: page.state });
    }
  }

  // paneforge doesn't call `onLayoutChange` when Enter toggles the skin.
  $effect(() => {
    if (skinSize !== undefined) document.documentElement.style.setProperty("--skin-size", String(skinSize));
  });

  $effect.pre(() => {
    const hash = page.url.hash;
    if (hash) {
      const sectionName = hash.substring(1) as SectionName;
      if (preferences.sectionOrder.some((section) => section.name === sectionName)) {
        internalState.tabValue = sectionName;
      }
    }
  });

  afterNavigate(async ({ from, to, willUnload, shallow, type }) => {
    if (shallow && type === "goto") return;

    if (from && to) {
      const { params: fromParams } = from;
      const { params: toParams } = to;
      if (
        fromParams &&
        toParams &&
        (fromParams.ign !== toParams.ign || fromParams.profile !== toParams.profile) &&
        !willUnload
      ) {
        internalState.openCommand = false;
      }
    }

    const navigationKey = routeKey;
    try {
      // Saved stats may still have another profile selected.
      const profile = await currentStats(ign, profileId);
      if (navigationKey === routeKey) {
        rewriteURL(profile);
      }
    } catch {
      // The stats boundary shows the error; SvelteKit doesn't handle this callback's promise.
    }
  });
</script>

{#snippet embedPending()}{/snippet}
{#snippet statsPending()}
  <StatsSkeleton />
{/snippet}
<!-- A plain value on the server render; a streamed promise on client-side navigation (see +page.server.ts). The pending
     snippet is only passed for the promise: during SSR it would replace the embed, and without it navigation would wait
     for the stream. -->
{#key data.embed}
  <svelte:boundary pending={data.embed instanceof Promise ? embedPending : undefined}>
    {const embed = $derived(await data.embed)}
    {#if embed}
      <SEO embedData={embed} />
    {/if}
  </svelte:boundary>
{/key}

<div class="@container/parent relative">
  <PaneGroup
    direction="horizontal"
    autoSaveId="skycryptStats"
    keyboardResizeBy={5}
    bind:this={paneGroup}
    class="overflow-visible!">
    <Pane
      order={0}
      defaultSize={30}
      minSize={15}
      maxSize={40}
      collapsible
      class="hidden flex-[0_0_calc(var(--skin-size)*1%)]! @[75rem]/parent:block">
      {#if skinSize !== 0}
        <SkinColumn profileView={profileViewPromise} {ign} />
      {/if}
    </Pane>
    <PaneResizer
      aria-label="Resize player skin"
      onDraggingChange={(dragging) => (internalState.skinResizing = dragging)}
      class="group/resizer peer/resizer fixed top-12 bottom-[max(var(--anchor-height,0px),var(--video-height,0px))] left-[max(0.75rem,calc(var(--skin-size)*1vw))] z-20 hidden w-6 -translate-x-1/2 items-center justify-center outline-none @[75rem]/parent:flex">
      <div
        class="pointer-events-none absolute top-[min(calc(50dvh-1.5rem),calc(100%-2rem))] h-12 w-1.5 -translate-y-1/2 rounded-full bg-foreground/60 ring-1 ring-background/40 transition-[height,background-color] duration-150 ease-out group-hover/resizer:h-16 group-hover/resizer:bg-foreground group-focus-visible/resizer:h-16 group-focus-visible/resizer:bg-foreground group-focus-visible/resizer:ring-3 group-focus-visible/resizer:ring-ring group-data-active/resizer:h-16 group-data-active/resizer:bg-foreground motion-reduce:transition-none"></div>
    </PaneResizer>
    {#if skinSize !== 0}
      <!-- Outside the resizer, whose z-index would lift it over the video ad. -->
      <div
        class="pointer-events-none fixed top-12 bottom-0 left-[calc(var(--skin-size)*1vw-1px)] hidden w-px bg-foreground/50 opacity-0 transition-opacity duration-150 ease-out peer-hover/resizer:opacity-100 peer-focus-visible/resizer:opacity-100 peer-data-active/resizer:opacity-100 @[75rem]/parent:block"></div>
    {/if}
    <Pane order={1} defaultSize={70} class="min-w-0 flex-1! overflow-visible!">
      {#key routeKey}
        <!-- During SSR a pending snippet replaces the content. -->
        <svelte:boundary pending={browser || !data.statsLoaded ? statsPending : undefined}>
          {const profileView = $derived(await profileViewPromise)}
          <Main
            data={profileView.profile}
            allStats={allStats?.current ?? []}
            combined={profileView.sections?.(internalState.tabValue) ?? null}
            enchantments={enchantments?.current ?? []} />

          {#snippet failed(err, reset)}
            <div class="flex h-dvh items-center justify-center">
              <Notice
                title={
                  isAppError(err) && err.status === 404
                    ? "Player or profile not found"
                    : "An unexpected error has occurred"
                }
                type="error"
                error={err}
                retry={reset} />
            </div>
          {/snippet}
        </svelte:boundary>
      {/key}
    </Pane>
  </PaneGroup>
</div>
