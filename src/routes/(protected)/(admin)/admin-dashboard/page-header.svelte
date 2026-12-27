<script lang="ts">
  import type { Snippet } from "svelte";
  import { getBreadcrumb } from "./breadcrumb.svelte.js";

  type Props = {
    title: string;
    media?: Snippet;
    badges?: Snippet;
    description?: Snippet | string;
    actions?: Snippet;
  };

  let { title, media, badges, description, actions }: Props = $props();

  const breadcrumb = getBreadcrumb();
  $effect(() => {
    breadcrumb.title = title;
  });
</script>

<svelte:head>
  <title>{title} | SkyCrypt Admin</title>
</svelte:head>

<div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
  <div class="flex min-w-0 items-center gap-4">
    {@render media?.()}
    <div class="flex min-w-0 flex-col gap-1">
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <h1
          id="page-title"
          tabindex="-1"
          class="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere outline-none">
          {title}
        </h1>
        {@render badges?.()}
      </div>
      {#if description}
        <div class="text-sm text-muted-foreground">
          {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
        </div>
      {/if}
    </div>
  </div>
  {#if actions}
    <div
      class="flex shrink-0 flex-wrap gap-2 max-sm:grid-cols-[auto_auto] min-[22rem]:max-sm:has-[>:nth-child(3)]:grid">
      {@render actions()}
    </div>
  {/if}
</div>
