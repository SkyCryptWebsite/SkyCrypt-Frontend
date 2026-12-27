<script lang="ts">
  import { genericTooltipTether, getInternalState } from "$ctx";
  import * as Avatar from "$ui/avatar";
  import * as Tooltip from "$ui/tooltip";
  import Image from "@lucide/svelte/icons/image";
  import { type Snippet } from "svelte";
  import { onceInView } from "#lib/shared/in-view";
  import { cn } from "#lib/shared/utils";

  type ImageProps = {
    src: string;
    class?: string;
  };

  type Props = {
    image?: ImageProps;
    class?: string;
    children?: Snippet;
    progress?: Snippet;
    tooltip?: Snippet;
  };

  let { image, class: classNames, children: propsChildren, progress, tooltip }: Props = $props();

  let hasBeenInViewport = $state(false);

  const internalState = getInternalState();
</script>

<Tooltip.Trigger
  class={cn("flex w-full max-w-fit items-center gap-2 rounded-xl border bg-background/50 py-2", classNames)}
  onclick={() => (internalState.content = tooltip)}
  tether={genericTooltipTether}
  payload={{
    class:
      "z-50 max-w-md space-y-2 rounded-xl border glass bg-transparent p-4 text-sm break-normal wrap-break-word whitespace-normal! glass-bg-popover performance:bg-popover",
    sideOffset: 6,
    side: "top",
    align: "center",
    children: tooltip,
    showTooltip: tooltip != undefined
  }}>
  {#snippet child({ props })}
    <div {...props} {@attach image && onceInView(() => (hasBeenInViewport = true))}>
      <div class="flex items-center gap-2 px-2">
        {#if image}
          {#if hasBeenInViewport}
            <Avatar.Root class="aspect-square size-12 rounded-none after:border-none">
              <Avatar.Image
                loading="lazy"
                src={image.src}
                alt=""
                class={cn("size-full rounded-none object-contain [image-rendering:pixelated]", image.class)} />
              <Avatar.Fallback>
                <Image class="size-full" />
              </Avatar.Fallback>
            </Avatar.Root>
          {:else}
            <div>
              <Image class="size-12" />
            </div>
          {/if}
        {/if}
        {@render propsChildren?.()}
      </div>
      {@render progress?.()}
    </div>
  {/snippet}
</Tooltip.Trigger>
