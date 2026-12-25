<script lang="ts">
  import { browser } from "$app/env";
  import { getPreferences } from "$ctx";
  import { Skeleton } from "$ui/skeleton";
  import { reportBoundaryError } from "$utils";
  import Image from "@lucide/svelte/icons/image";
  import { Avatar } from "bits-ui";
  import { cubicOut } from "svelte/easing";
  import { MediaQuery } from "svelte/reactivity";
  import { fade } from "svelte/transition";
  import type { StatsOutput } from "#lib/shared/api/orval-generated";

  // Lives outside the profile boundary so the skin viewer keeps spinning from loading into the loaded profile
  const { profileView, ign }: { profileView: Promise<{ profile: StatsOutput }>; ign: string } = $props();

  const preferences = getPreferences();
  const isWide = new MediaQuery("(min-width: 1210px)");
  let skinFailed = $state(false);
  const showStaticSkin = $derived(preferences.performanceMode || skinFailed);
  // Only Skin3D awaits this, and it isn't rendered on narrow screens or in performance mode. The page's boundary shows
  // the error.
  const player = $derived.by(() => {
    const promise = profileView.then(({ profile }) => profile);
    promise.catch(() => {});
    return promise;
  });
</script>

{#snippet noSkin()}{/snippet}

<div
  class="@container fixed top-1/2 left-0 z-10 hidden h-dvh w-[calc(var(--skin-size)*1vw)] -translate-y-1/2 @[75rem]/parent:block">
  {#if showStaticSkin}
    <!-- Keyed so a new profile shows the skeleton again, as a boundary's pending snippet only shows on creation -->
    {#key profileView}
      <!-- The page shows the error -->
      <svelte:boundary onerror={() => {}}>
        {#snippet pending()}
          <div class="flex size-full items-center justify-center">
            <Skeleton class="h-128 w-56" />
          </div>
        {/snippet}
        {const { profile } = $derived(await profileView)}
        <Avatar.Root class="flex size-full items-center justify-center">
          {#snippet child({ props })}
            <div transition:fade={{ duration: 300, easing: cubicOut }} {...props}>
              <Avatar.Image
                loading="lazy"
                src="https://nmsr.nickac.dev/fullbody/{profile.uuid}?no=shadow"
                alt="{profile.username}'s avatar"
                class="max-h-128 object-cover" />
              <Avatar.Fallback>
                <Image class="size-24 object-cover text-foreground" />
              </Avatar.Fallback>
            </div>
          {/snippet}
        </Avatar.Root>
      </svelte:boundary>
    {/key}
  {:else if browser && isWide.current}
    <!-- Browser only, so the pending snippet is too: the server render drops a pending boundary's content, and
         SvelteKit finds the remote functions Skin3D imports only through the server build. -->
    <svelte:boundary pending={browser ? noSkin : undefined} onerror={reportBoundaryError}>
      {const { default: Skin3D } = $derived(await import("#lib/components/misc/Skin3D.svelte"))}
      <Skin3D {player} {ign} showStaticSkin={() => (skinFailed = true)} class="h-full" />
    </svelte:boundary>
  {/if}
</div>
