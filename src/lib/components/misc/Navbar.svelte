<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { getInternalState, getPreferences, getProfileContext } from "$ctx";
  import { Button } from "$ui/button";
  import { Separator } from "$ui/separator";
  import ArrowBigLeft from "@lucide/svelte/icons/arrow-big-left";
  import ArrowBigRight from "@lucide/svelte/icons/arrow-big-right";
  import { ScrollArea } from "bits-ui";
  import { tick, type Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import ScrollAreaPrimitive from "#lib/components/ScrollAreaPrimitive.svelte";
  import type { SectionName } from "#lib/sections/types";
  import { tabCrossfade } from "#lib/shared/tab-crossfade";

  const { children }: { children?: Snippet } = $props();

  const profile = $derived(getProfileContext().current);
  const preferences = getPreferences();
  const internalState = getInternalState();

  const filteredSectionOrderPreferences = $derived(
    preferences.sectionOrder.filter((s) => s.name !== "Inventory" || profile.apiSettings?.inventory !== false)
  );
  const activeIndex = $derived(filteredSectionOrderPreferences.findIndex((s) => s.name === internalState.tabValue));
  const previousSection = $derived(filteredSectionOrderPreferences[activeIndex - 1]);
  const nextSection = $derived(filteredSectionOrderPreferences[activeIndex + 1]);

  let navbarElement = $state<HTMLDivElement | null>(null);

  const [send, receive] = tabCrossfade();

  function handleSectionClick(sectionName: SectionName) {
    internalState.tabValue = sectionName;
    scrollToTab(sectionName);
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    goto(`#${sectionName}`, { shallow: true, state: page.state });
  }

  function scrollToTab(sectionName: SectionName, retries = 5) {
    const link = document.querySelector(`button[data-id="${sectionName}"]`);

    if (!link) {
      // Button may not be in the DOM yet — bits-ui's ScrollArea.Viewport sometimes mounts children
      // a frame later than its root. Retry on rAF, bounded.
      if (retries > 0) requestAnimationFrame(() => scrollToTab(sectionName, retries - 1));
      return;
    }

    link.scrollIntoView({
      behavior: prefersReducedMotion.current ? "auto" : "smooth",
      block: "center",
      inline: "center"
    });
  }

  $effect(() => {
    if (!navbarElement) return;

    const stickyTop = parseInt(getComputedStyle(navbarElement).top) || 0;
    const observer = new IntersectionObserver(
      ([e]) => {
        internalState.navbarPinned = e.boundingClientRect.top <= stickyTop && e.intersectionRatio < 1;
      },
      {
        threshold: [1],
        rootMargin: `-${stickyTop + 1}px 0px` // shrink the viewport to element top value +1px to trigger observer when element has reach it's sticky position
      }
    );
    observer.observe(navbarElement);

    return () => {
      observer.disconnect();
      internalState.navbarPinned = false;
    };
  });

  // Depends on filteredSectionOrderPreferences so it re-runs once the tab buttons populate,
  // since the target button is rendered from that list and may not exist on the initial mount tick.
  $effect(() => {
    const sectionName = internalState.tabValue;
    if (!navbarElement || !sectionName) return;
    if (!filteredSectionOrderPreferences.some((s) => s.name === sectionName)) return;
    if (page.url.hash !== `#${sectionName}`) return;

    let cancelled = false;

    void tick().then(() => {
      if (cancelled) return;
      scrollToTab(sectionName);
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      goto(`#${sectionName}`, { shallow: true, replace: true, state: page.state });
    });

    return () => {
      cancelled = true;
    };
  });
</script>

<ScrollAreaPrimitive
  type="scroll"
  class="group sticky! top-[calc(3rem+env(safe-area-inset-top,0))] z-30 overflow-clip"
  data-pinned={internalState.navbarPinned}
  bind:ref={navbarElement}>
  {#snippet viewportChildren()}
    <div class="mx-6 my-2 flex flex-nowrap items-center gap-2 font-semibold whitespace-nowrap text-foreground/80">
      {#each filteredSectionOrderPreferences as section, index (index)}
        {const isActive = $derived(internalState.tabValue === section.name)}

        <Button
          class="relative isolate motion-preset-focus motion-preset-slide-right rounded-full bg-transparent px-2 py-3 text-base font-semibold text-inherit motion-delay-[calc(sibling-index()*0.05s)] hover:bg-foreground/20 data-[active=true]:bg-foreground/20 data-[active=true]:text-foreground"
          data-id={section.name}
          data-active={isActive}
          onclick={() => handleSectionClick(section.name)}>
          {#if isActive}
            <div
              class="absolute inset-0 rounded-full bg-primary"
              in:send={{ key: "active-tab" }}
              out:receive={{ key: "active-tab" }}></div>
          {/if}

          <span class="relative">
            {section.name.replaceAll("_", " ")}
          </span>
        </Button>
      {/each}
    </div>
    <Separator class="bg-primary" orientation="horizontal" />
  {/snippet}

  <ScrollArea.Scrollbar
    orientation="horizontal"
    class="z-10 flex h-0.5 w-full origin-center translate-y-[-0.44rem] touch-none transition-all duration-300 ease-out select-none group-hover:h-2 group-hover:-translate-y-1">
    <ScrollArea.Thumb class="rounded-full bg-primary" />
  </ScrollArea.Scrollbar>
</ScrollAreaPrimitive>

<div class="flex flex-col flex-nowrap gap-y-5 px-4 pb-4 @[75rem]/parent:px-8 @[75rem]/parent:pb-8">
  {@render children?.()}

  <div class="flex items-center justify-between">
    {#if previousSection}
      <Button
        class="flex items-center justify-between text-lg"
        onclick={() => handleSectionClick(previousSection.name)}>
        <ArrowBigLeft class="fill-foreground" />
        {previousSection.name.replaceAll("_", " ")}
      </Button>
    {:else}
      <div></div>
    {/if}
    {#if nextSection}
      <Button class="flex items-center justify-between text-lg" onclick={() => handleSectionClick(nextSection.name)}>
        {nextSection.name.replaceAll("_", " ")}
        <ArrowBigRight class="fill-foreground" />
      </Button>
    {/if}
  </div>
</div>
