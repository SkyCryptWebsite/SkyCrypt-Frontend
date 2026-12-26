<script lang="ts">
  import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import CircleXIcon from "@lucide/svelte/icons/circle-x";
</script>

<svelte:head>
  <title>{page.status === 404 ? "Page not found" : "Something went wrong"} | SkyCrypt</title>
</svelte:head>

<main class="flex h-[calc(100dvh-3rem)] w-full flex-col items-center justify-center">
  <Empty.Root class="w-full max-w-md grow-0 border glass">
    <Empty.Header>
      <Empty.Media variant="icon" class="border bg-inherit">
        <CircleXIcon />
      </Empty.Media>
      <Empty.Title>Oops! Something went wrong</Empty.Title>
      <Empty.Description>Try again or contact us if the problem persists.</Empty.Description>
      <Empty.Description>{page.status}: {page.error?.message}</Empty.Description>
    </Empty.Header>
    <Empty.Content class="flex-row items-center-safe justify-center-safe gap-4">
      {#if page.url.pathname.startsWith("/newsroom")}
        <Button href={resolve("/newsroom")}>Back to the Newsroom</Button>
      {:else}
        <Button href="/">Go home</Button>
      {/if}

      <Button href={PUBLIC_DISCORD_INVITE} variant="outline" target="_blank">Join our Discord</Button>
    </Empty.Content>
  </Empty.Root>
</main>
