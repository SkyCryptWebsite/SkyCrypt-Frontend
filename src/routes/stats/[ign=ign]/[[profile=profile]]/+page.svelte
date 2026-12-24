<script lang="ts">
  import { browser } from "$app/env";
  import { afterNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { getInternalState, getPreferences } from "$ctx";
  import { untrack } from "svelte";
  import { SEO } from "#lib/components/misc";
  import { isAppError, Notice } from "#lib/components/notices";
  import Main from "#lib/layouts/stats/Main.svelte";
  import SkinColumn from "#lib/layouts/stats/SkinColumn.svelte";
  import StatsError from "#lib/layouts/stats/StatsError.svelte";
  import StatsSkeleton from "#lib/layouts/stats/StatsSkeleton.svelte";
  import type { SectionName } from "#lib/sections/types";
  import type { StatsOutput } from "#lib/shared/api/orval-generated";
  import {
    getAllStats,
    getCombinedProfileStats,
    getProfileStats,
    getSelectedProfileStats,
    listEnchantments
  } from "#lib/shared/api/skycrypt-api.remote";
  import { getGenericTitle } from "#lib/shared/embedGenerator";
  import { type PageServerData } from "./$types";

  const { data }: { data: PageServerData } = $props();

  const preferences = getPreferences();
  const internalState = getInternalState();
  const ign = $derived(page.params.ign || "");
  const profileId = $derived(page.params.profile);
  const routeKey = $derived(`${ign}/${profileId || ""}`);
  // Browser only: during SSR the boundary below renders its pending snippet and ignores the content, so server-side
  // fetches were thrown away (and the prerendered queries fetched this site's own public URL).
  const profileViewPromise = $derived(browser ? loadProfileView(ign, profileId) : new Promise<never>(() => {}));

  async function loadProfileView(uuid: string, requestedProfileId: string | undefined) {
    const allStatsPromise = getAllStats(__PRERENDER_VERSION__);
    const enchantmentsPromise = listEnchantments(__PRERENDER_VERSION__);
    const profilePromise = requestedProfileId
      ? getProfileStats({ uuid, profileId: requestedProfileId })
      : getSelectedProfileStats({ uuid });
    // Loads beside the stats and isn't awaited: the sections show their own loading state and errors. Without a profile
    // in the URL, only the stats say which one is selected.
    let combined = requestedProfileId ? startCombined(uuid, requestedProfileId) : null;
    const [profile, allStats, enchantments] = await Promise.all([profilePromise, allStatsPromise, enchantmentsPromise]);
    if (!combined && profile.uuid && profile.profile_id) combined = startCombined(profile.uuid, profile.profile_id);

    return { profile, allStats, combined, enchantments };
  }

  function startCombined(uuid: string, profileId: string) {
    const combined = getCombinedProfileStats({ uuid, profileId });
    // A query only starts once something reads it.
    untrack(() => combined.catch(() => {}));
    return combined;
  }

  // A crawler's head comes from the embed instead.
  let loadedProfile = $state.raw<StatsOutput>();
  $effect(() => {
    const view = profileViewPromise;
    loadedProfile = undefined;
    view.then(
      ({ profile }) => {
        if (view === profileViewPromise) loadedProfile = profile;
      },
      () => {}
    );
  });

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
      const { profile } = await profileViewPromise;
      if (navigationKey === routeKey) {
        rewriteURL(profile);
      }
    } catch {
      // The stats boundary shows the error; SvelteKit doesn't handle this callback's promise.
    }
  });
</script>

{#if data.embed}
  <SEO embedData={data.embed} />
{/if}
<svelte:head>
  {#if !data.embed}
    <title>{loadedProfile ? `${getGenericTitle(loadedProfile)} | SkyCrypt` : `${ign} | SkyCrypt`}</title>
    {#if loadedProfile?.uuid}
      <link rel="icon" href="https://nmsr.nickac.dev/face/{loadedProfile.uuid}" sizes="32x32" type="image/png" />
    {/if}
  {/if}
</svelte:head>

<div class="@container/parent relative">
  <SkinColumn profileView={profileViewPromise} {ign} />

  {#key routeKey}
    <svelte:boundary>
      {const profileView = $derived(await profileViewPromise)}
      <Main
        data={profileView.profile}
        allStats={profileView.allStats}
        combined={profileView.combined}
        enchantments={profileView.enchantments} />

      {#snippet pending()}
        <StatsSkeleton />
      {/snippet}

      {#snippet failed(err, reset)}
        {#if isAppError(err) && err.status === 404}
          <!-- Only crawlers get the error page for this: a visitor's page is sent before the player is looked up. -->
          <StatsError status={err.status} message={err.message} />
        {:else}
          <div class="flex h-dvh items-center justify-center">
            <Notice title="An unexpected error has occurred" type="error" error={err} retry={reset} />
          </div>
        {/if}
      {/snippet}
    </svelte:boundary>
  {/key}
</div>
