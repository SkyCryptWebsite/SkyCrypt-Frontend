<script lang="ts">
  import * as Popover from "$ui/popover";
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import type { Snippet } from "svelte";

  let { updatedAt, children }: { updatedAt?: string; children?: Snippet } = $props();

  const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
  const label = $derived(
    updatedAt
      ? `Hasn't updated since ${dateFormat.format(new Date(updatedAt))}`
      : "Hasn't updated since it left the API"
  );
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<span class="contents" onclick={(event) => event.preventDefault()}>
  <Popover.Root>
    <Popover.Trigger openOnHover openDelay={100}>
      {#snippet child({ props })}
        <span
          {...props}
          role="button"
          tabindex="0"
          class="inline-flex cursor-help items-center gap-1 rounded-sm align-[-0.125em] text-minecraft-6 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {#if children}
            {@render children()}
          {:else}
            <TriangleAlertIcon class="ml-1 size-4" />
            <span class="sr-only">{label}</span>
          {/if}
        </span>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content
      class="w-64 gap-1 rounded-xl border glass bg-transparent p-3 text-sm text-pretty shadow-none ring-0 glass-bg-popover performance:bg-popover"
      sideOffset={8}>
      <p class="font-semibold text-foreground">{label}</p>
      <p class="text-muted-foreground">
        The player has hidden this from the API or hasn't been looked up since, so this is the last value SkyCrypt saw.
      </p>
    </Popover.Content>
  </Popover.Root>
</span>
