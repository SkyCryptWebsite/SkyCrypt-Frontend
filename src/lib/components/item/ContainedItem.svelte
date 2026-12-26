<script lang="ts">
  import Image from "@lucide/svelte/icons/image";
  import { Avatar } from "bits-ui";
  import type { StrippedItem } from "#lib/shared/api/orval-generated";
  import ResolvedItemImage from "./ResolvedItemImage.svelte";

  let { piece }: { piece: StrippedItem } = $props();
</script>

<div class="relative flex aspect-square items-center justify-center overflow-clip p-0">
  <Avatar.Root>
    <ResolvedItemImage
      src={piece.texture_path}
      alt={piece.display_name}
      class="h-auto w-8 select-none [image-rendering:pixelated]" />
    <Avatar.Fallback>
      <Image class="size-8" />
    </Avatar.Fallback>
  </Avatar.Root>
  {#if (piece.Count ?? 0) > 1}
    <span class="absolute right-0 bottom-0 text-xs text-foreground">
      {piece.Count}
    </span>
  {/if}
</div>
