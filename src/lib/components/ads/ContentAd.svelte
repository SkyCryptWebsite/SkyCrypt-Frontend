<script lang="ts">
  import { dev } from "$app/env";
  import { page } from "$app/state";
  import { getInternalState } from "$ctx";
  import { cn } from "$utils";
  import { AD_REPORT } from "#lib/shared/ads";
  import { getAdFree } from "#lib/shared/ads.remote";

  let { id }: { id: string } = $props();
  const internalState = getInternalState();

  // Unfilled and blocked placements fire no render event, so the holder stays collapsed until an ad arrives.
  let filled = $state(false);
  let outgrown = $state(0);

  // NitroPay picks from these by the holder's rendered width. Capped at 100px tall to match the stats layout.
  function createAd(node: HTMLElement) {
    filled = false;
    // This ad scrolls through where toasts sit. 280px fits the header, the newsroom toast and the ad, so toasts can be on top while the ad is lower than that.
    const belowTopToast = new IntersectionObserver(
      (entries) => (internalState.toastsOnTop = entries.at(-1)!.isIntersecting),
      { rootMargin: "-280px 0px 100px" }
    );
    const onRendered = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string; adInfo?: { bidder?: string } }>).detail;
      if (detail?.id !== node.id) return;
      filled = detail.adInfo?.bidder !== "blank";
      if (filled) belowTopToast.observe(node);
    };
    document.addEventListener("nitroAds.rendered", onRendered);
    window.nitroAds.createAd(node.id, {
      sizes: [
        [970, 90],
        [728, 90],
        [320, 100],
        [320, 50]
      ],
      renderVisibleOnly: true,
      report: AD_REPORT,
      demo: dev
    });
    // Widening the skin can leave too little room for the chosen ad.
    const createdWidth = node.clientWidth;
    const observer = new ResizeObserver(() => {
      if (filled && node.clientWidth < createdWidth && node.scrollWidth > node.clientWidth) outgrown += 1;
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      belowTopToast.disconnect();
      internalState.toastsOnTop = false;
      document.removeEventListener("nitroAds.rendered", onRendered);
    };
  }
</script>

<svelte:boundary>
  {#snippet failed()}{/snippet}
  {#if !(await getAdFree())}
    <!-- Recreated per profile, as NitroPay asks of SPAs; params rather than the URL so shallow rewrites don't count. -->
    {#key `${page.route.id}${JSON.stringify(page.params)}${outgrown}`}
      <div
        {id}
        class={cn("flex items-center justify-center", filled ? "min-h-24" : "h-0 min-h-0! overflow-hidden")}
        {@attach createAd}></div>
    {/key}
  {/if}
</svelte:boundary>
