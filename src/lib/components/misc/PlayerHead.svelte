<script lang="ts">
  import type { PublicProfile } from "$types";
  import * as Avatar from "$ui/avatar";
  import type { ClassValue } from "svelte/elements";
  import { cn } from "#lib/shared/utils";

  let {
    profile,
    name,
    class: className
  }: { profile: PublicProfile | null; name: string; class?: ClassValue } = $props();
</script>

<Avatar.Root class={cn("size-4 shrink-0 rounded-none after:rounded-none", className)} aria-hidden="true">
  {#if profile?.minecraft}
    <Avatar.Image
      src="https://nmsr.nickac.dev/face/{profile.minecraft.uuid}?width=128"
      alt=""
      loading="lazy"
      class="rounded-none [image-rendering:pixelated]" />
  {/if}
  <Avatar.Fallback class="rounded-none text-[0.5rem] font-semibold">{name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
</Avatar.Root>
