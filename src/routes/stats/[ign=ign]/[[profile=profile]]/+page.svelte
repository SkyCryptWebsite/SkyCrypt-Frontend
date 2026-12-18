<script lang="ts">
  import { browser } from "$app/env";
  import { afterNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { getInternalState, getPreferences } from "$ctx";
  import { SEO } from "#lib/components/misc";
  import { isAppError, Notice } from "#lib/components/notices";
  import Main from "#lib/layouts/stats/Main.svelte";
  import SkinColumn from "#lib/layouts/stats/SkinColumn.svelte";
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
  import { createDiscordEmbed, serializeDiscordEmbed } from "#lib/shared/discordEmbed";
  import { type PageServerData } from "./$types";

  const { data }: { data: PageServerData } = $props();

  const preferences = getPreferences();
  const internalState = getInternalState();
  const ign = $derived(page.params.ign || "");
  const profileId = $derived(page.params.profile);
  const routeKey = $derived(`${ign}/${profileId || ""}`);
  // Browser only: during SSR the boundary below renders its pending snippet and ignores the content, so server-side
  // fetches were thrown away (and the prerendered queries fetched this site's own public URL). The head still gets the
  // embed from +page.server.ts.
  const profileViewPromise = $derived(browser ? loadProfileView(ign, profileId) : new Promise<never>(() => {}));

  async function loadProfileView(uuid: string, requestedProfileId: string | undefined) {
    const allStatsPromise = getAllStats(__PRERENDER_VERSION__);
    const enchantmentsPromise = listEnchantments(__PRERENDER_VERSION__);
    const profile = requestedProfileId
      ? await getProfileStats({ uuid, profileId: requestedProfileId })
      : await getSelectedProfileStats({ uuid });
    const combinedPromise =
      profile.uuid && profile.profile_id
        ? getCombinedProfileStats({ uuid: profile.uuid, profileId: profile.profile_id })
        : Promise.resolve(null);
    const [allStats, combined, enchantments] = await Promise.all([
      allStatsPromise,
      combinedPromise,
      enchantmentsPromise
    ]);

    return { profile, allStats, combined, enchantments };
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

<!-- A plain value on the server render; a streamed promise on client-side navigation (see +page.server.ts). -->
<svelte:head>
  {#await data.embed then embed}
    {#if embed?.username}
      <svelte:element this={"script"} id="discord:component-embed" type="application/json">
        {serializeDiscordEmbed(createDiscordEmbed(embed))}
      </svelte:element>
    {/if}
  {/await}
</svelte:head>

{#await data.embed then embed}
  {#if embed}
    <SEO embedData={embed} />
  {/if}
{/await}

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
        <div class="flex h-dvh items-center justify-center">
          <Notice
            title={isAppError(err) && err.status === 404
              ? "Player or profile not found"
              : "An unexpected error has occurred"}
            type="error"
            error={err}
            retry={reset} />
        </div>
      {/snippet}
    </svelte:boundary>
  {/key}
</div>
