<script lang="ts">
  import { getHoverContext, getProfileContext } from "$ctx";
  import * as Dialog from "$ui/dialog";
  import * as Drawer from "$ui/drawer";
  import { titleCase } from "#lib/shared/helper";

  const profile = $derived(getProfileContext().current);

  const apiSettings = $derived(Object.entries(profile.apiSettings ?? {}).filter(([_, value]) => !value));

  const isHover = getHoverContext();
</script>

<div class="mx-auto w-full max-w-lg overflow-clip">
  <div class="bg-primary py-1 text-center text-xl font-semibold uppercase">Notice</div>
  <div class="p-5 text-center text-base font-medium text-pretty">
    <p>
      {new Intl.ListFormat("en").format(apiSettings.map(([key]) => titleCase(key)))}
      {apiSettings.length === 1 ? "is" : "are"} not available for {profile.username} due to limited API access.
    </p>
    <p>
      {#if isHover.current}
        {@render modal()}
      {:else}
        {@render drawer()}
      {/if}
      how to enable full API access.
    </p>
  </div>
</div>

{#snippet video()}
  <video
    preload="metadata"
    poster="/img/enable-api-thumbnail.avif"
    muted
    loop
    disablepictureinpicture
    disableremoteplayback
    controlslist="nodownload noremoteplayback noplaybackrate"
    controls
    autoplay
    playsinline
    class="data-[is-hover=false]:rounded-t-lg data-[is-hover=true]:rounded-none"
    data-is-hover={isHover.current}>
    <source src="/video/enable-api-h264.mp4" type="video/mp4" />

    Your browser does not support the video tag.
  </video>
{/snippet}

{#snippet modal()}
  <Dialog.Root>
    <Dialog.Trigger class="text-primary underline">See here</Dialog.Trigger>
    <Dialog.Content class="w-full overflow-clip p-0 sm:max-w-5xl">
      <Dialog.Title class="sr-only">How to enable full API access</Dialog.Title>
      {@render video()}
    </Dialog.Content>
  </Dialog.Root>
{/snippet}

{#snippet drawer()}
  <Drawer.Root setBackgroundColorOnScale={false}>
    <Drawer.Trigger class="text-primary underline">See here</Drawer.Trigger>

    <Drawer.Content class="before:glass before:glass-bg-popover [&>div:first-child]:mb-4">
      <Drawer.Title class="sr-only">How to enable full API access</Drawer.Title>
      {@render video()}
    </Drawer.Content>
  </Drawer.Root>
{/snippet}
