<script lang="ts" module>
  import { isHttpError } from "@sveltejs/kit";

  export function isAppError(error: unknown): error is App.Error {
    if (typeof error !== "object" || error === null || isHttpError(error)) return false;
    const { status, message } = error as Partial<App.Error>;
    return typeof status === "number" && typeof message === "string";
  }
</script>

<script lang="ts">
  import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import CircleX from "@lucide/svelte/icons/circle-x";
  import Info from "@lucide/svelte/icons/info";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import type { HttpError } from "@sveltejs/kit";
  import { Button } from "bits-ui";
  import { log } from "evlog/client";
  import type { Snippet } from "svelte";
  import { cn } from "#lib/shared/utils";

  type Props = {
    title: string;
    children?: Snippet;
    text?: string;
    type: "error" | "warning" | "info";
    class?: string;
    error?: Error | HttpError | unknown;
    retry?: () => void;
  };

  let { title, children, text, type, class: className, error: fullError, retry }: Props = $props();

  const appError = $derived(isAppError(fullError) ? fullError : undefined);
  const httpError = $derived(
    isHttpError(fullError) ? { status: fullError.status, message: fullError.body.message } : appError
  );

  $effect(() => {
    if (!fullError) return;
    // Expected 4xx (unknown player or profile) stay in the dev console; the rest reach HyperDX.
    if (appError || (httpError && httpError.status < 500)) {
      log.debug({ action: "client.notice_error", title, error: fullError });
    } else {
      log.warn({ action: "client.notice_error", title, error: fullError });
    }
  });
</script>

<div
  class={cn(
    "space-y-5 rounded-xl p-6 data-[type=error]:text-input data-[type=info]:text-secondary data-[type=warning]:text-accent-4 @[75rem]/parent:p-8",
    "performance:data-[type=error]:bg-destructive performance:data-[type=info]:bg-secondary performance:data-[type=warning]:bg-accent-4 standard:backdrop-blur-lg standard:data-[type=error]:bg-destructive/5 standard:data-[type=info]:bg-secondary/5 standard:data-[type=warning]:bg-accent-4/5",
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
    {#if type === "info"}
      <Info class="size-8" />
    {/if}
    <h3 class="text-2xl font-semibold">{title}</h3>
  </div>

  {#if children}
    {@render children?.()}
  {:else if text}
    <p>{text}</p>
  {/if}

  {#if type === "error"}
    {#if httpError}
      <p class="text-center">
        {httpError.status}
        {httpError.message}
      </p>
    {:else if fullError instanceof Error}
      <p class="text-center">
        {fullError.message}
        {fullError.name}
        {fullError.stack}
        {fullError.cause}
      </p>
    {:else}
      <p class="text-center">An unknown error has occurred.</p>
    {/if}

    <p class="text-center">
      If applicable, please report this error on our <Button.Root
        target="_blank"
        href={PUBLIC_DISCORD_INVITE}
        class="underline">
        Discord
      </Button.Root>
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
