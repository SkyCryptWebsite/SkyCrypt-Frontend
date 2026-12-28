<script lang="ts">
  import * as Avatar from "$ui/avatar";
  import type { ClassValue } from "svelte/elements";
  import { cn } from "#lib/shared/utils";

  /** The initials of `name` show until the face has loaded, or an empty tile without one. */
  let { uuid, name, class: className }: { uuid?: string; name?: string; class?: ClassValue } = $props();
</script>

<Avatar.Root class={cn("size-4 shrink-0 rounded-none after:rounded-none after:border-0", className)} aria-hidden="true">
  {#if uuid}
    <Avatar.Image
      src="https://nmsr.nickac.dev/face/{uuid}?width=128"
      alt=""
      loading="lazy"
      class="rounded-none [image-rendering:pixelated]" />
  {/if}
  <Avatar.Fallback class={["rounded-none text-[0.5rem] font-semibold", !name && "bg-foreground/10"]}>
    {name?.slice(0, 2).toUpperCase()}
  </Avatar.Fallback>
</Avatar.Root>
