<script lang="ts">
  import { ScrollArea } from "$ui/scroll-area";
  import { cn } from "$utils";
  import type { ScrollAreaScrollbarProps } from "bits-ui";
  import type { Snippet } from "svelte";
  import { scrollSideways } from "./ScrollAreaPrimitive.svelte";

  type Props = {
    children: Snippet;
    class?: string;
    orientation?: ScrollAreaScrollbarProps["orientation"];
    viewportClasses?: string;
    border?: boolean;
  };

  let { children, class: className, orientation = "vertical", viewportClasses, border = false }: Props = $props();

  let viewportRef = $state<HTMLElement | null>(null);
</script>

<ScrollArea
  bind:viewportRef
  class={cn("group/scroll h-fit", { "rounded-xl border": border }, className)}
  type="auto"
  {orientation}
  scrollbarYClasses="py-2"
  scrollbarXClasses="px-2"
  viewportClasses={cn(
    "rounded-xl scroll-fade-36 group-data-[orientation=horizontal]/scroll:w-full group-data-[orientation=horizontal]/scroll:scroll-fade-x group-data-[orientation=vertical]/scroll:h-full group-data-[orientation=vertical]/scroll:max-h-144 group-data-[orientation=vertical]/scroll:scroll-fade-y",
    viewportClasses
  )}
  data-orientation={orientation}
  onwheel={orientation === "horizontal" ? (event) => scrollSideways(viewportRef, event) : undefined}>
  <div
    class="relative flex gap-2 pt-4 group-data-[orientation=horizontal]/scroll:w-max group-data-[orientation=horizontal]/scroll:flex-nowrap group-data-[orientation=vertical]/scroll:flex-wrap sm:gap-4">
    {@render children?.()}
  </div>
</ScrollArea>
