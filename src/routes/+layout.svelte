<script lang="ts">
  import { building } from "$app/env";
  import { browser, dev } from "$app/env";
  import {
    PUBLIC_UMAMI_ENABLE_HEATMAPS,
    PUBLIC_UMAMI_HOST_URL,
    PUBLIC_UMAMI_RECORDER_URL,
    PUBLIC_UMAMI_SCRIPT_URL,
    PUBLIC_UMAMI_WEBSITE_ID
  } from "$app/env/public";
  import { beforeNavigate, goto } from "$app/navigation";
  import { page, updated } from "$app/state";
  import {
    initEnabledPacks,
    initFavorites,
    initInternalState,
    initNewsroomNotifications,
    initPreferences,
    initRecentSearches,
    initTheme,
    PacksContext,
    setHoverContext,
    setMobileContext,
    setPacksContext
  } from "$ctx";
  import * as Drawer from "$ui/drawer";
  import { Separator } from "$ui/separator";
  import * as Sheet from "$ui/sheet";
  import Wifi from "@lucide/svelte/icons/wifi";
  import WifiOff from "@lucide/svelte/icons/wifi-off";
  import { Tooltip } from "bits-ui";
  import { log } from "evlog/client";
  import { mode, ModeWatcher, setMode } from "mode-watcher";
  import { onMount, type Snippet } from "svelte";
  import SvelteSeo from "svelte-seo";
  import { toast, Toaster, type ToasterProps } from "svelte-sonner";
  import { MediaQuery, SvelteURLSearchParams } from "svelte/reactivity";
  import NitroAds from "#lib/components/ads/NitroAds.svelte";
  import Footer from "#lib/components/footer/Footer.svelte";
  import Header from "#lib/components/header/Header.svelte";
  import { CommandPalette, JsonLd, PerformanceMode } from "#lib/components/misc";
  import FestiveLights from "#lib/components/misc/FestiveLights.svelte";
  import NewPostsNotifier from "#lib/components/newsroom/NewPostsNotifier.svelte";
  import SiteBanners from "#lib/components/newsroom/SiteBanners.svelte";
  import { IsHover } from "#lib/hooks/is-hover.svelte.js";
  import "./layout.css";
  import { IsMobile } from "#lib/hooks/is-mobile.svelte.js";
  import { getAdFree } from "#lib/shared/ads.remote";
  import type { ResourcePackConfig } from "#lib/shared/api/orval-generated";
  import { listResourcePacks } from "#lib/shared/api/skycrypt-api.remote";
  import { isHolidaySeason } from "#lib/shared/holiday";
  import { getActiveBanners, listLatestPostsForNotifications } from "#lib/shared/newsroom.remote";
  import { isBeta } from "#lib/shared/release-channel";

  let { children }: { children: Snippet } = $props();
  const loadThemeEditor = () => import("#lib/components/theme-editor/ThemeEditor.svelte");
  let isMobile = $state(new IsMobile());
  let isHover = $state(new IsHover());
  let toastId: string | number = $state(0);
  let commandLoading = $state(false);

  const { ign } = $derived(page.params);
  const showNewsroomToast = $derived(page.url.pathname !== "/" && !page.url.pathname.startsWith("/newsroom"));
  const preferences = initPreferences();
  const showSnow = $derived(browser && isHolidaySeason() && preferences.festive && !preferences.performanceMode);
  const enabledPacks = initEnabledPacks();
  const themeContext = initTheme();
  const internalState = initInternalState();
  const isStatsPage = $derived(page.url.pathname.startsWith("/stats/"));
  const isNarrow = new MediaQuery("(max-width: 600px)");
  // Toasts covering an ad count against its viewability: from this width the right rail ad fills the bottom-right corner.
  const hasRail = new MediaQuery("(min-width: 1768px)");
  // Below this width a 356px toast and the bottom-left video ad can't sit side by side.
  const besideVideo = new MediaQuery("(min-width: 800px)");
  const toasterAdLift = $derived(
    besideVideo.current ? "var(--anchor-height, 0px)" : "max(var(--anchor-height, 0px), var(--video-height, 0px))"
  );
  const toasterPosition = $derived<ToasterProps["position"]>(
    isNarrow.current || (hasRail.current && !isStatsPage) ? "bottom-center" : "bottom-right"
  );
  // The dashboards' fixed sidebars span the full viewport height and would cover the footer.
  const showFooter = $derived(!/^\/(admin-)?dashboard(\/|$)/.test(page.url.pathname));
  // NitroPay asks SPAs to tear down and recreate placements on every navigation. Params, not the pathname, so shallow URL rewrites don't count.
  const adPageKey = $derived(`${page.route.id}${JSON.stringify(page.params)}`);
  const showAds = $derived(!/^\/((admin-)?dashboard|login)(\/|$)/.test(page.url.pathname));
  const noEmbedUrls = ["/stats/", "/newsroom", "/login", "/dashboard"];
  let resourcePacks = $state.raw<ResourcePackConfig[]>([]);
  const packs = new PacksContext(() => resourcePacks);
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://sky.shiiyu.moe/#website",
    name: "SkyCrypt",
    url: "https://sky.shiiyu.moe",
    description: "A beautiful site for sharing your SkyBlock profile 🍣",
    publisher: {
      "@type": "Organization",
      "@id": "https://sky.shiiyu.moe/#organization",
      name: "SkyCrypt",
      url: "https://sky.shiiyu.moe",
      logo: "https://sky.shiiyu.moe/img/skycrypt-logo.avif"
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://sky.shiiyu.moe/stats/{search_term_string}"
      },
      "query-input": "required name=search_term_string"
    }
  } as const;

  function updateOnlineStatus() {
    toast.dismiss(toastId);
    toastId = toast.loading("Checking connection status...");

    setTimeout(() => {
      if (navigator.onLine) {
        toast.dismiss(toastId);

        toastId = toast.success("You are now online!", {
          icon: Wifi,
          description: "Connection has been restored!",
          duration: 5000
        });
      } else {
        toast.dismiss(toastId);

        toastId = toast.error("You are now offline!", {
          icon: WifiOff,
          description: "Please check your connection and try again.",
          duration: 5000
        });
      }
    }, 1000);
  }

  function handleKeydown(e: KeyboardEvent) {
    // Autofill dispatches keydown events without a `key`.
    if (typeof e.key !== "string") return;
    // Single-key shortcuts must not steal characters typed into fields.
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === preferences.keybind) {
      e.preventDefault();
      internalState.openCommand = true;
    }
    if (dev && e.key.toLowerCase() === "p") {
      // toggle performance mode for testing
      preferences.performanceMode = !preferences.performanceMode;
    }
    if (dev && e.key.toLowerCase() === "m") {
      // toggle minecraft styled tooltips for testing
      preferences.mctooltip = !preferences.mctooltip;
    }
    if (dev && e.key.toLowerCase() === "t") {
      // toggle minecraft styled tooltips for testing
      setMode(mode.current === "light" ? "dark" : "light");
    }
  }

  function handleOutboundClick(event: MouseEvent) {
    // Cast target to Element or HTMLElement so .closest() is recognized
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest("a");
    if (!anchor || !anchor.href) return;

    // Only track outbound links that don't already have a custom Umami event
    const isOutbound = anchor.host && anchor.host !== window.location.host;
    const hasCustomEvent = anchor.hasAttribute("data-umami-event");

    if (isOutbound && !hasCustomEvent && typeof umami !== "undefined") {
      umami.track("outbound-link-click", { url: anchor.href });
    }
  }

  initFavorites();
  initNewsroomNotifications();

  initRecentSearches();
  setMobileContext(isMobile);
  setHoverContext(isHover);
  setPacksContext(packs);

  onMount(() => {
    if (preferences.performanceModeForced) {
      toast.warning("Performance Mode Locked", {
        id: "performance-mode-locked",
        description:
          "SkyCrypt could not access hardware graphics acceleration, so Performance Mode has been locked on. Enable graphics acceleration in your browser settings and reload SkyCrypt to restore Standard Mode.",
        duration: 10000,
        closeButton: false
      });
    }
  });

  beforeNavigate(({ type, shallow }) => {
    if (shallow && type === "goto") return;
    if (type === "leave" || type === "link") return;

    commandLoading = true;

    setTimeout(() => {
      commandLoading = false;
      internalState.openCommand = false;
    }, 1000);
  });

  // A tab left open never navigates, so it would run an old build forever. Once a new build is out, reload it when
  // it's hidden or nobody has touched it for a while. Never on signed-in pages: the post editor can hold unsaved work.
  const STALE_IDLE_MS = 10 * 60_000;
  let lastInput = Date.now();
  const markInput = () => (lastInput = Date.now());
  $effect(() => {
    if (!updated.current || page.route.id?.startsWith("/(protected)")) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "hidden" || Date.now() - lastInput > STALE_IDLE_MS) location.reload();
    }, 60_000);
    return () => clearInterval(interval);
  });

  beforeNavigate(({ willUnload, to, shallow, type }) => {
    if (shallow && type === "goto") return;

    if (updated.current && !willUnload && to?.url) {
      location.href = to.url.href;
    }
  });

  onMount(() => {
    const urlParams = new SvelteURLSearchParams(window.location.search);
    const themeParam = urlParams.get("theme");
    if (themeParam) {
      toast.promise(
        import("#lib/shared/themes/sharing")
          .then(({ parseThemeFromURL }) => parseThemeFromURL(window.location.href))
          .then((decoded) => {
            if (decoded) {
              themeContext.saveTheme(decoded);
              internalState.themeEditorId = decoded.metadata.id;
              internalState.themeEditorOpen = true;
            }
          })
          .catch((err) => {
            log.error({ action: "theme.import_from_url", error: err });
          })
          .finally(() => {
            // Clean up URL to prevent re-parsing on reload
            urlParams.delete("theme");
            const newUrl = `${page.url.pathname}${urlParams.toString() ? "?" + urlParams.toString() : ""}${page.url.hash}`;
            // eslint-disable-next-line svelte/no-navigation-without-resolve
            goto(newUrl, { shallow: true, replace: true, state: page.state });
          }),
        {
          loading: "Importing theme...",
          success: "Theme imported successfully!",
          error: "Failed to import theme."
        }
      );
    }
    return () => {
      // Clean up URL on unmount just in case
      const urlParams = new SvelteURLSearchParams(window.location.search);
      if (urlParams.has("theme")) {
        urlParams.delete("theme");
        const newUrl = `${page.url.pathname}${urlParams.toString() ? "?" + urlParams.toString() : ""}${page.url.hash}`;
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        goto(newUrl, { shallow: true, replace: true, state: page.state });
      }
    };
  });

  $effect(() => {
    const query = listResourcePacks(__PRERENDER_VERSION__);
    if (Array.isArray(query.current)) {
      resourcePacks = query.current;
      enabledPacks.configure(query.current);
    }
  });
</script>

<ModeWatcher
  defaultMode="dark"
  defaultTheme="default"
  themeStorageKey="skycryptActiveTheme"
  darkClassNames={["dark"]}
  lightClassNames={["light"]}
  themeColors={{ dark: "#282828", light: "#dbdbdb" }} />

<svelte:document onkeydown={handleKeydown} onclick={handleOutboundClick}></svelte:document>

<svelte:window
  ononline={updateOnlineStatus}
  onoffline={updateOnlineStatus}
  onpointerdown={markInput}
  onkeydown={markInput}
  onwheel={markInput} />

<svelte:head>
  {#if !noEmbedUrls.some((url) => page.url.pathname.startsWith(url))}
    <link rel="icon" href="/favicon.png?v=20261028" sizes="32x32" type="image/png" />
  {/if}
  {#if PUBLIC_UMAMI_SCRIPT_URL && PUBLIC_UMAMI_WEBSITE_ID && !building}
    <script
      defer
      src={PUBLIC_UMAMI_SCRIPT_URL}
      data-website-id={PUBLIC_UMAMI_WEBSITE_ID}
      data-host-url={PUBLIC_UMAMI_HOST_URL}></script>
    {#if PUBLIC_UMAMI_ENABLE_HEATMAPS === "true" && PUBLIC_UMAMI_RECORDER_URL}
      <script
        defer
        src={PUBLIC_UMAMI_RECORDER_URL}
        data-website-id={PUBLIC_UMAMI_WEBSITE_ID}
        data-host-url={PUBLIC_UMAMI_HOST_URL}></script>
    {/if}
  {/if}
</svelte:head>

{#if !noEmbedUrls.some((url) => page.url.pathname.startsWith(url))}
  <SvelteSeo
    title="SkyCrypt"
    description="A beautiful site for sharing your SkyBlock profile 🍣"
    canonical={page.url.pathname === "/"
      ? "https://sky.shiiyu.moe/"
      : `https://sky.shiiyu.moe${page.url.pathname.replace(/\/$/, "")}`}
    openGraph={{
      title: "SkyBlock Stats",
      description: "A beautiful site for sharing your SkyBlock profile 🍣",
      site_name: "SkyCrypt",
      url:
        page.url.pathname === "/"
          ? "https://sky.shiiyu.moe/"
          : `https://sky.shiiyu.moe${page.url.pathname.replace(/\/$/, "")}`,
      type: "website",
      images: [
        {
          url: "https://sky.shiiyu.moe/img/skycrypt-logo.avif",
          width: 500,
          height: 500,
          alt: "SkyCrypt Logo"
        }
      ]
    }}
    twitter={{
      card: "summary",
      title: "SkyBlock Stats",
      description: "A beautiful site for sharing your SkyBlock profile 🍣",
      image: "https://sky.shiiyu.moe/img/skycrypt-logo.avif",
      imageAlt: "SkyCrypt Logo"
    }} />
  <JsonLd data={websiteJsonLd} />
{/if}

<Toaster
  theme="dark"
  closeButton={isHover.current}
  position={toasterPosition}
  offset={{ bottom: `calc(24px + ${toasterAdLift})` }}
  mobileOffset={{ bottom: `calc(16px + ${toasterAdLift})` }}
  class="sm:mr-8"
  pauseWhenPageIsHidden={true}
  toastOptions={{
    class: "standard:glass! performance:bg-popover! gap-2! rounded-xl! border! text-foreground!",

    classes: {
      closeButton: "bg-secondary!",
      description: "text-pretty!",
      title: "text-pretty!"
    }
  }} />

{#if isBeta || dev}
  {#await import("#lib/components/notices/BetaNotice.svelte") then { default: BetaNotice }}
    <BetaNotice />
  {/await}
{/if}

{#if browser && !preferences.performanceMode}
  <PerformanceMode />
{/if}

<div
  class="group pointer-events-none fixed inset-0 isolate z-[-1] h-dvh"
  data-isStatsPage={page.url.pathname.startsWith("/stats") && !page.error}>
  <div
    class="relative z-10 size-full bg-background [background-image:var(--bg-url)] bg-cover bg-scroll bg-center bg-no-repeat max-[1210px]:group-data-[isStatsPage=true]:blur-lg">
  </div>

  <div
    class="absolute inset-0 z-20 size-full [background-image:var(--bg-url)] bg-cover bg-scroll bg-center bg-no-repeat blur-lg group-data-[isStatsPage=false]:hidden max-[1210px]:hidden"
    style="--percent: 30%; clip-path: polygon(var(--percent) 0%, 100% 0%, 100% 100%, var(--percent) 100%);">
  </div>
  {#if showSnow}
    {#await import("#lib/components/misc/PixelSnow.svelte") then { default: PixelSnow }}
      <PixelSnow
        class="absolute! inset-0 z-30"
        lightMode={mode.current === "light"}
        color={mode.current === "light" ? "#7c93b8" : "#ffffff"}
        density={0.1}
        accumulate />
    {/await}
  {/if}
  <Separator
    class="absolute inset-0 top-12 left-[calc(30%-1px)] z-50 h-full group-data-[isStatsPage=false]:hidden max-[1210px]:hidden"
    orientation="vertical" />
</div>

<Header />
{#if browser && isHolidaySeason() && preferences.festive}
  <FestiveLights />
{/if}
<!-- The admin dashboard's fixed sidebar would sit on top of them; staff manage banners there instead. -->
{#if !page.url.pathname.startsWith("/admin-dashboard")}
  <svelte:boundary>
    {#snippet failed()}{/snippet}
    <SiteBanners banners={await getActiveBanners()} />
  </svelte:boundary>
{/if}
{#if showNewsroomToast}
  <svelte:boundary>
    {#snippet failed()}{/snippet}
    <NewPostsNotifier posts={await listLatestPostsForNotifications({ limit: 5 })} />
  </svelte:boundary>
{/if}

<div class="min-h-[calc(100dvh-3rem)]">
  <Tooltip.Provider delayDuration={0}>{@render children()}</Tooltip.Provider>
</div>
<!-- Awaited during SSR so the entitlement ships with the page instead of gating ads behind a client request. -->
{#if showAds}
  <svelte:boundary>
    {#snippet failed()}{/snippet}
    {#if !(await getAdFree())}
      {#key adPageKey}
        <NitroAds rails={!isStatsPage} />
      {/key}
    {/if}
  </svelte:boundary>
{/if}
{#if showFooter}
  <Footer />
{/if}
<CommandPalette {ign} bind:loading={commandLoading} />

{#if !isMobile.current}
  <Sheet.Root bind:open={internalState.themeEditorOpen}>
    <Sheet.Content
      side="left"
      class="top-12! h-[calc(100%-3rem)]! w-[30%]! max-w-none! overflow-y-auto glass p-4 glass-bg-popover *:data-dialog-close:border *:data-dialog-close:border-border *:data-dialog-close:bg-transparent standard:bg-transparent!"
      showOverlay={false}
      escapeKeydownBehavior="ignore"
      interactOutsideBehavior="ignore"
      preventScroll={false}>
      {#await loadThemeEditor() then { default: ThemeEditor }}
        <ThemeEditor />
      {/await}
    </Sheet.Content>
  </Sheet.Root>
{/if}

{#if isMobile.current}
  <Drawer.Root bind:open={internalState.themeEditorOpen} shouldScaleBackground={true}>
    <Drawer.Content
      class="before:glass before:glass-bg-popover standard:dark:before:bg-transparent [&>div:first-child]:my-4">
      <div class="overflow-auto p-4">
        {#await loadThemeEditor() then { default: ThemeEditor }}
          <ThemeEditor />
        {/await}
      </div>
    </Drawer.Content>
  </Drawer.Root>
{/if}

{#if !isHover.current}
  <Drawer.Root
    bind:open={() => !!internalState.content, (v) => v}
    shouldScaleBackground={false}
    setBackgroundColorOnScale={false}
    onOpenChange={(open) => {
      if (!open) internalState.content = undefined;
    }}>
    <Drawer.Content class="before:glass before:bg-transparent before:glass-bg-popover">
      <div class="mx-auto w-full overflow-auto p-6">
        {@render internalState.content?.()}
      </div>
    </Drawer.Content>
  </Drawer.Root>
{/if}
