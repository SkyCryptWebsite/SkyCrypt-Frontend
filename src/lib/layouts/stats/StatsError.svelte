<script lang="ts">
  import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
  import { page } from "$app/state";
  import { getInternalState } from "$ctx";
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import { Separator } from "$ui/separator";
  import CircleXIcon from "@lucide/svelte/icons/circle-x";
  import SearchIcon from "@lucide/svelte/icons/search";

  const { status, message }: { status: number; message?: string } = $props();

  const internalState = getInternalState();
  const notFound = $derived(status === 404);
  const target = $derived(
    page.params.profile ? `${page.params.ign}'s ${page.params.profile} profile` : page.params.ign
  );
  const title = $derived(notFound ? `Can't find ${target}` : "Oops! Something went wrong");
</script>

<svelte:head>
  <title>{title} | SkyCrypt</title>
</svelte:head>

<main class="flex h-[calc(100dvh-3rem)] w-full flex-col items-center justify-center">
  <Empty.Root class="w-full max-w-md grow-0 border glass">
    <Empty.Header class="rounded">
      <Empty.Media variant="icon" class="border bg-inherit">
        <CircleXIcon />
      </Empty.Media>
      <Empty.Title>{title}</Empty.Title>
      {#if !notFound}
        <Empty.Description>An error occurred while trying to fetch the stats for '{page.params.ign}'</Empty.Description>
        <Empty.Description>Try again or contact us if the problem persists.</Empty.Description>
        <Separator />
      {/if}
      <Empty.Description>{status}: {message}</Empty.Description>
    </Empty.Header>
    <Empty.Content class="flex flex-row items-center-safe justify-center-safe gap-4">
      {#if notFound}
        <Button onclick={() => (internalState.openCommand = true)}>
          <SearchIcon />
          Search again
        </Button>
        <Button href="/" variant="outline">Go home</Button>
      {:else}
        <Button href="/" variant="default">Go home</Button>

        <Button href={PUBLIC_DISCORD_INVITE} variant="outline" target="_blank">Join our Discord</Button>
      {/if}
    </Empty.Content>
  </Empty.Root>
</main>
