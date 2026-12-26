<script lang="ts">
  import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import CircleX from "@lucide/svelte/icons/circle-x";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import { Button } from "bits-ui";
  import type { Snippet } from "svelte";
  import { cn } from "#lib/shared/utils";

  type Props = {
    title: string;
    children?: Snippet;
    type: "error" | "warning";
    class?: string;
    error?: unknown;
    retry?: () => void;
  };

  let { title, children, type, class: className, error, retry }: Props = $props();

  const appError = $derived(error as App.Error | undefined);
</script>

<div
  class={cn(
    "space-y-5 rounded-xl p-6 data-[type=error]:text-input data-[type=warning]:text-accent-4 @[75rem]/parent:p-8",
    "performance:data-[type=error]:bg-destructive performance:data-[type=warning]:bg-accent-4 standard:backdrop-blur-lg standard:data-[type=error]:bg-destructive/5 standard:data-[type=warning]:bg-accent-4/5",
    className
  )}
  data-type={type}>
  <div class="flex items-center justify-start gap-2">
    {#if type === "error"}
      <CircleX class="size-8" />
    {/if}
    {#if type === "warning"}
      <CircleAlert class="size-8" />
    {/if}
    <h3 class="text-2xl font-semibold">{title}</h3>
  </div>

  {@render children?.()}

  {#if type === "error"}
    {#if appError}
      <p class="text-center">
        {appError.status}
        {appError.message}
      </p>
    {:else}
      <p class="text-center">An unknown error has occurred.</p>
    {/if}

    <p class="text-center">
      If applicable, please report this error on our
      <Button.Root target="_blank" href={PUBLIC_DISCORD_INVITE} class="underline">Discord</Button.Root>
    </p>

    {#if retry}
      <div class="flex justify-center">
        <Button.Root
          onclick={retry}
          class="group/retry flex items-center gap-1 rounded-full bg-destructive px-4 py-2 text-white">
          Retry
          <RotateCcw class="size-4 transition-all duration-150 group-hover/retry:-rotate-90" />
        </Button.Root>
      </div>
    {/if}
  {/if}
</div>
