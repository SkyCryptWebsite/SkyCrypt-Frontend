<script lang="ts" module>
  /** Scrolls the viewport sideways with a vertical wheel, and lets the page scroll once an edge is reached. */
  export function scrollSideways(viewport: HTMLElement | null, event: WheelEvent) {
    if (!viewport) return;

    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    const atRightEdge = viewport.scrollLeft >= maxScroll - 1;
    const atLeftEdge = viewport.scrollLeft <= 1;

    const scrollAmount = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;

    if (atRightEdge && scrollAmount > 0) return;
    if (atLeftEdge && scrollAmount < 0) return;

    event.preventDefault();
    viewport.scrollLeft += scrollAmount;
  }
</script>

<script lang="ts">
  import { ScrollArea, type WithoutChild } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    viewClass,
    children,
    viewportChildren,
    ...restProps
  }: WithoutChild<ScrollArea.RootProps> & {
    viewClass?: string;
    viewportChildren?: ScrollArea.ViewportProps["children"];
  } = $props();

  let viewRef = $state<HTMLElement | null>(null);
</script>

<ScrollArea.Root bind:ref class={className} {...restProps}>
  <ScrollArea.Viewport bind:ref={viewRef} class={viewClass} onwheel={(event) => scrollSideways(viewRef, event)}>
    {@render viewportChildren?.()}
  </ScrollArea.Viewport>
  {@render children?.()}
</ScrollArea.Root>
