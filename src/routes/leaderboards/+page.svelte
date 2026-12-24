<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import * as InputGroup from "$ui/input-group";
  import { Separator } from "$ui/separator";
  import SearchIcon from "@lucide/svelte/icons/search";
  import SearchXIcon from "@lucide/svelte/icons/search-x";
  import { format } from "numerable";
  import SvelteSeo from "svelte-seo";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { crossfade } from "svelte/transition";
  import { JsonLd } from "#lib/components/misc";
  import { SectionSubtitle } from "#lib/components/sections";
  import type { LeaderboardInfo } from "#lib/shared/api/orval-generated";
  import { listLeaderboards } from "#lib/shared/api/skycrypt-api.remote";
  import { groupBoards } from "#lib/shared/leaderboards";

  const SEARCH_LIMIT = 150;

  const [send, receive] = crossfade({
    duration: () => (prefersReducedMotion.current ? 0 : 300),
    easing: cubicOut
  });

  const list = $derived(await listLeaderboards());
  const categories = $derived(list.categories ?? []);
  const selected = $derived(
    categories.find((category) => category.id === page.url.searchParams.get("category")) ?? categories[0]
  );

  let search = $state("");
  const term = $derived(search.trim().toLowerCase());
  const matches = $derived(
    term
      ? categories.flatMap((category) =>
          (category.leaderboards ?? [])
            .filter((board) => `${board.group ?? ""} ${board.name ?? ""}`.toLowerCase().includes(term))
            .map((board) => ({ category, board }))
        )
      : []
  );
  const matchGroups = $derived(
    categories
      .map((category) => ({
        category,
        boards: matches
          .slice(0, SEARCH_LIMIT)
          .filter((match) => match.category === category)
          .map((match) => match.board)
      }))
      .filter((group) => group.boards.length > 0)
  );

  const description = $derived(
    `The top ${format(list.size ?? 1000)} players and profiles SkyCrypt has seen in every skill, slayer, dungeon, collection and more.`
  );

  const ORIGIN = "https://sky.shiiyu.moe";
  const indexUrl = `${ORIGIN}${resolve("/leaderboards")}`;
  const isCategoryPage = $derived(selected !== categories[0]);
  const title = $derived(isCategoryPage ? `${selected?.name} Leaderboards | SkyCrypt` : "Leaderboards | SkyCrypt");
  // Each category lists different boards, so a category link is its own canonical URL.
  const canonicalUrl = $derived(isCategoryPage ? `${indexUrl}?category=${selected?.id}` : indexUrl);

  const jsonLd = $derived({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#page`,
    name: title,
    description,
    url: canonicalUrl,
    isPartOf: { "@type": "WebSite", name: "SkyCrypt", url: `${ORIGIN}/` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "Home", item: `${ORIGIN}/` },
        { name: "Leaderboards", item: indexUrl },
        ...(isCategoryPage ? [{ name: selected?.name, item: canonicalUrl }] : [])
      ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb }))
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: selected?.leaderboards?.length ?? 0,
      itemListElement: (selected?.leaderboards ?? []).map((board, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: board.group ? `${board.group} ${board.name}` : board.name,
        url: `${ORIGIN}${resolve("/leaderboards/[leaderboard]", { leaderboard: board.id ?? "" })}`
      }))
    }
  });
</script>

<SvelteSeo
  {title}
  {description}
  canonical={canonicalUrl}
  openGraph={{
    type: "website",
    title,
    description,
    url: canonicalUrl,
    site_name: "SkyCrypt",
    images: [{ url: "https://sky.shiiyu.moe/img/skycrypt-logo.avif", width: 500, height: 500, alt: "SkyCrypt Logo" }]
  }}
  twitter={{
    card: "summary",
    title,
    description,
    image: "https://sky.shiiyu.moe/img/skycrypt-logo.avif",
    imageAlt: "SkyCrypt Logo"
  }} />

<JsonLd data={jsonLd} />

{#snippet boardLinks(boards: LeaderboardInfo[])}
  <ul class="grid grid-cols-1 gap-2 @lg:grid-cols-2 @4xl:grid-cols-3">
    {#each boards as board (board.id)}
      <li class="min-w-0">
        <a
          href={resolve("/leaderboards/[leaderboard]", { leaderboard: board.id ?? "" })}
          data-sveltekit-preload-data="hover"
          class="flex min-h-12 items-center rounded-xl border bg-background/50 px-4 py-2 font-bold transition-[scale,background-color] duration-300 ease-out interact:scale-95 interact:bg-foreground/10">
          <span class="truncate">{board.name}</span>
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

<main
  class="mx-auto max-w-7xl pt-5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))]">
  <div
    class="@container space-y-4 rounded-xl border glass p-4 glass-brightness-150 glass-contrast-60 md:p-6 dark:glass-brightness-50 dark:glass-contrast-100">
    <header>
      <h1 class="text-2xl font-semibold sm:text-3xl">Leaderboards</h1>
      <p class="max-w-2xl font-semibold text-pretty text-muted-foreground">{description}</p>
      <Separator class="my-4 w-full" />
    </header>

    <InputGroup.Root class="mx-auto h-11 @3xl:max-w-sm">
      <InputGroup.Addon>
        <SearchIcon aria-hidden="true" />
      </InputGroup.Addon>
      <InputGroup.Input
        type="search"
        bind:value={search}
        placeholder="Search leaderboards"
        aria-label="Search leaderboards" />
    </InputGroup.Root>

    <div class="space-y-4">
      {#if term}
        <div class="space-y-4 rounded-xl border p-4">
          <SectionSubtitle class="my-0 normal-case">
            <span aria-live="polite">
              {format(matches.length)}
              {matches.length === 1 ? "leaderboard" : "leaderboards"} match "{search.trim()}"
            </span>
          </SectionSubtitle>
          {#if matches.length === 0}
            <EmptyStat
              icon={SearchXIcon}
              title="No leaderboards found"
              description="Try a skill, a mob, a collection item or a dungeon floor." />
          {:else}
            {#each matchGroups as { category, boards } (category.id)}
              <section class="space-y-2" aria-labelledby="match-{category.id}">
                <h3 id="match-{category.id}" class="font-bold text-muted-foreground">{category.name}</h3>
                {@render boardLinks(boards)}
              </section>
            {/each}
            {#if matches.length > SEARCH_LIMIT}
              <p class="font-semibold text-muted-foreground">
                Showing the first {SEARCH_LIMIT}. Type more of the name to narrow it down.
              </p>
            {/if}
          {/if}
        </div>
      {:else if categories.length === 0}
        <EmptyStat
          icon={SearchXIcon}
          title="No leaderboards yet"
          description="SkyCrypt builds the leaderboards from the profiles people look up. Check back soon." />
      {:else if selected}
        <div class="grid grid-cols-1 gap-4 @4xl:grid-cols-[14rem_minmax(0,1fr)]">
          <nav
            aria-label="Leaderboard categories"
            class="rounded-xl border p-2 @4xl:sticky @4xl:top-28 @4xl:self-start">
            <ul class="flex gap-1 overflow-x-auto @4xl:flex-col @4xl:overflow-visible">
              {#each categories as category (category.id)}
                <li class="shrink-0">
                  <a
                    href="{resolve('/leaderboards')}?category={category.id}"
                    aria-current={category === selected ? "page" : undefined}
                    data-sveltekit-noscroll
                    data-sveltekit-replacestate
                    class="relative isolate flex min-h-11 items-center justify-between gap-4 rounded-full px-4 font-semibold text-foreground/80 transition-colors hover:bg-foreground/20 focus-visible:bg-foreground/20 aria-[current=page]:text-foreground">
                    {#if category === selected}
                      <div
                        class="absolute inset-0 -z-10 rounded-full bg-primary"
                        in:send={{ key: "active-category" }}
                        out:receive={{ key: "active-category" }}></div>
                    {/if}
                    {category.name}
                    <span class="text-sm tabular-nums opacity-70">{format(category.leaderboards?.length ?? 0)}</span>
                  </a>
                </li>
              {/each}
            </ul>
          </nav>
          <div class="min-w-0 space-y-4">
            {#each groupBoards(selected.leaderboards ?? []) as [group, boards] (group)}
              <section class="space-y-4 rounded-xl border p-4" aria-labelledby="group-{selected.id}-{group}">
                <SectionSubtitle>
                  <span id="group-{selected.id}-{group}">{group || selected.name}</span>
                </SectionSubtitle>
                {@render boardLinks(boards)}
              </section>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</main>
