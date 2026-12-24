<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import * as Breadcrumb from "$ui/breadcrumb";
  import { Separator } from "$ui/separator";
  import * as Table from "$ui/table";
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import TrophyIcon from "@lucide/svelte/icons/trophy";
  import { formatDistanceToNowStrict } from "date-fns";
  import { format } from "numerable";
  import SvelteSeo from "svelte-seo";
  import { FindPlayer, OutdatedMark, PlayerFace } from "#lib/components/leaderboards";
  import { JsonLd } from "#lib/components/misc";
  import Pagination from "#lib/components/newsroom/Pagination.svelte";
  import { Notice } from "#lib/components/notices";
  import { AdditionStat } from "#lib/components/stats";
  import type { LeaderboardEntry } from "#lib/shared/api/orval-generated";
  import { getLeaderboard, listLeaderboards } from "#lib/shared/api/skycrypt-api.remote";
  import {
    entryAnchor,
    formatLeaderboardValue,
    LEADERBOARD_MODES,
    LEADERBOARD_PAGE_SIZE,
    MODE_EMOJI,
    MODE_LABELS,
    parseMode,
    parsePage,
    playerHref,
    playerName,
    shortAmount
  } from "#lib/shared/leaderboards";

  const id = $derived(page.params.leaderboard ?? "");
  const mode = $derived(parseMode(page.url.searchParams.get("mode")));
  const pageNumber = $derived(parsePage(page.url.searchParams.get("page")));

  const [board, list] = $derived(
    await Promise.all([
      getLeaderboard({ leaderboard: id, mode, page: pageNumber, limit: LEADERBOARD_PAGE_SIZE }),
      listLeaderboards()
    ])
  );

  const info = $derived(board.leaderboard ?? {});
  const entries = $derived(board.entries ?? []);
  const category = $derived(list.categories?.find((c) => c.leaderboards?.some((b) => b.id === id)));
  const totalPages = $derived(Math.ceil((board.total ?? 0) / (board.limit ?? LEADERBOARD_PAGE_SIZE)));
  const boardHref = $derived(resolve("/leaderboards/[leaderboard]", { leaderboard: id }));
  const modeQuery = (m: string) => (m === "all" ? "" : `?mode=${m}`);

  const group = $derived(info.group === info.name ? undefined : info.group);
  const boardTitle = $derived(group ? `${group} ${info.name}` : (info.name ?? ""));
  const title = $derived(`${boardTitle} Leaderboard | SkyCrypt`);
  const description = $derived(
    `The top ${info.profile ? "profiles" : "players"} in Hypixel SkyBlock by ${info.name}${group ? ` (${group})` : ""}, ranked by SkyCrypt.`
  );

  const ORIGIN = "https://sky.shiiyu.moe";
  // Each mode and page lists different entries, so each one is its own canonical URL.
  const canonicalUrl = $derived(
    `${ORIGIN}${boardHref}${modeQuery(mode)}${pageNumber > 1 ? `${mode === "all" ? "?" : "&"}page=${pageNumber}` : ""}`
  );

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
        { name: "Leaderboards", item: `${ORIGIN}${resolve("/leaderboards")}` },
        ...(category
          ? [{ name: category.name, item: `${ORIGIN}${resolve("/leaderboards")}?category=${category.id}` }]
          : []),
        { name: boardTitle, item: `${ORIGIN}${boardHref}` }
      ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb }))
    },
    mainEntity: {
      "@type": "ItemList",
      name: `${boardTitle} Leaderboard`,
      numberOfItems: board.total ?? entries.length,
      itemListOrder: info.ascending
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
      itemListElement: entries.map((entry) => {
        const formatted = formatLeaderboardValue(info, entry.value, entry.raw);
        const players = info.profile ? (entry.members ?? []) : [entry];
        const href = playerHref(players[0], entry.cute_name);
        return {
          "@type": "ListItem",
          position: entry.rank,
          name: `${players.map(playerName).join(", ")} (${entry.cute_name}): ${formatted.value}`,
          url: href && `${ORIGIN}${href}`
        };
      })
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

{#snippet profileName(entry: LeaderboardEntry)}
  {entry.cute_name}
  {#if entry.game_mode && MODE_EMOJI[entry.game_mode]}
    <span role="img" aria-label={entry.game_mode}>{MODE_EMOJI[entry.game_mode]}</span>
  {/if}
{/snippet}

{#snippet player(entry: LeaderboardEntry)}
  {#if info.profile}
    {const members = $derived(entry.members ?? [])}
    <div class="flex shrink-0 -space-x-1.5">
      {#each members.slice(0, 3) as member (member.uuid)}
        <PlayerFace uuid={member.uuid} class="size-6 rounded-md" />
      {/each}
    </div>
    <div class="flex min-w-0 flex-col font-bold">
      <span class="truncate">
        {#each members.slice(0, 3) as member, index (member.uuid)}
          <a
            href={playerHref(member, entry.cute_name)}
            data-sveltekit-preload-data="tap"
            class="underline-offset-4 hover:underline focus-visible:underline">
            {playerName(member)}
          </a>{#if index < Math.min(members.length, 3) - 1},{" "}{/if}
        {/each}
        {#if members.length > 3}
          <span class="text-muted-foreground">+{members.length - 3}</span>
        {/if}
      </span>
      <span class="truncate text-sm text-muted-foreground @2xl:hidden">{@render profileName(entry)}</span>
    </div>
  {:else}
    <PlayerFace uuid={entry.uuid} class="size-6 rounded-md" />
    <div class="flex min-w-0 flex-col font-bold">
      <a
        href={playerHref(entry, entry.cute_name)}
        data-sveltekit-preload-data="tap"
        class="truncate underline-offset-4 hover:underline focus-visible:underline">
        {playerName(entry)}
      </a>
      <span class="truncate text-sm text-muted-foreground @2xl:hidden">{@render profileName(entry)}</span>
    </div>
  {/if}
{/snippet}

<main
  class="mx-auto max-w-5xl pt-5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))]">
  <div
    class="@container space-y-4 rounded-xl border glass p-4 glass-brightness-150 glass-contrast-60 md:p-6 dark:glass-brightness-50 dark:glass-contrast-100">
    <header>
      <Breadcrumb.Root>
        <Breadcrumb.List class="text-base font-semibold">
          <Breadcrumb.Item>
            <Breadcrumb.Link href={resolve("/leaderboards")}>Leaderboards</Breadcrumb.Link>
          </Breadcrumb.Item>
          {#if category}
            <Breadcrumb.Separator />
            <Breadcrumb.Item>
              <Breadcrumb.Link href="{resolve('/leaderboards')}?category={category.id}">
                {category.name}
              </Breadcrumb.Link>
            </Breadcrumb.Item>
          {/if}
          {#if info.group}
            <Breadcrumb.Separator />
            <Breadcrumb.Item>
              <Breadcrumb.Page>{info.group}</Breadcrumb.Page>
            </Breadcrumb.Item>
          {/if}
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <h1 class="mt-1 text-2xl font-semibold text-balance sm:text-3xl">{info.name}</h1>
      <div class="mt-1 flex flex-col gap-x-4 @md:flex-row @md:flex-wrap">
        <AdditionStat text={info.profile ? "Profiles" : "Players"} data={format(board.total ?? 0)} />
        <AdditionStat text="Ranked By" data={info.profile ? "Whole profile" : "Each member"} />
        {#if info.ascending}
          <AdditionStat text="Best" data="Lowest" />
        {/if}
      </div>
      <Separator class="my-4 w-full" />
    </header>

    <nav aria-label="Game mode">
      <ul class="flex flex-wrap gap-2">
        {#each LEADERBOARD_MODES as m (m)}
          <li>
            <a
              href="{boardHref}{modeQuery(m)}"
              aria-current={m === mode ? "page" : undefined}
              data-sveltekit-noscroll
              class="flex min-h-11 items-center gap-1.5 rounded-full bg-foreground/10 px-4 font-semibold transition-[scale,background-color,color] duration-300 ease-out aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground interact:scale-95 interact:bg-foreground/20">
              {MODE_LABELS[m]}
              {#if MODE_EMOJI[m]}
                <span aria-hidden="true">{MODE_EMOJI[m]}</span>
              {/if}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    {#if mode === "all" && entries.length > 0}
      {#key id}
        <FindPlayer leaderboard={id} />
      {/key}
    {/if}

    {#if totalPages > 1}
      <Pagination page={pageNumber} {totalPages} baseHref="{boardHref}{modeQuery(mode)}" label="Pages, top" />
    {/if}

    {#if board.ready === false}
      <Notice type="warning" title="The leaderboards are being rebuilt">
        <p class="text-foreground/80">Some entries may be missing until the rebuild finishes.</p>
      </Notice>
    {/if}

    {#if entries.length === 0}
      <EmptyStat
        icon={TrophyIcon}
        title="Nobody on this leaderboard yet"
        description={
          mode === "all"
            ? "SkyCrypt adds profiles as people look them up."
            : `No ${MODE_LABELS[mode].toLowerCase()} profiles are on this leaderboard yet.`
        } />
    {:else}
      <div class="@lg:rounded-xl @lg:border">
        <Table.Root class="text-base [&_td]:px-2 @lg:[&_td]:px-3 [&_th]:px-2 @lg:[&_th]:px-3">
          <Table.Caption class="sr-only">{info.name} rankings</Table.Caption>
          <Table.Header>
            <Table.Row class="hover:bg-transparent">
              <Table.Head class="w-10 text-right font-bold text-muted-foreground @lg:w-16">#</Table.Head>
              <Table.Head class="w-full font-bold text-muted-foreground">
                {info.profile ? "Members" : "Player"}
              </Table.Head>
              <Table.Head class="hidden font-bold text-muted-foreground @2xl:table-cell">Profile</Table.Head>
              <Table.Head class="text-right font-bold whitespace-normal text-muted-foreground">{info.name}</Table.Head>
              <Table.Head class="hidden text-right font-bold text-muted-foreground @3xl:table-cell">Updated</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body class="px-0">
            <!-- data-linked instead of :target, which browsers don't update on client-side navigation. -->
            {#each entries as entry (entryAnchor(entry.profile_id, entry.uuid, info.profile))}
              {const anchor = $derived(entryAnchor(entry.profile_id, entry.uuid, info.profile))}
              {const full = $derived(formatLeaderboardValue(info, entry.value, entry.raw).value)}
              {const short = $derived(formatLeaderboardValue(info, entry.value, entry.raw, shortAmount).value)}
              <Table.Row
                id={anchor}
                data-linked={page.url.hash === `#${anchor}`}
                data-top={(entry.rank ?? Infinity) <= 3}
                class="group scroll-mt-24 font-bold data-[linked=true]:bg-primary/10 interact:bg-foreground/10">
                <Table.Cell
                  class="py-2 text-right text-muted-foreground tabular-nums group-data-[top=true]:text-accent-2">
                  {entry.rank}
                </Table.Cell>
                <Table.Cell class="max-w-0 py-2 @2xl:max-w-none">
                  <div class="flex min-w-0 items-center gap-2">{@render player(entry)}</div>
                </Table.Cell>
                <Table.Cell class="hidden py-2 text-muted-foreground @2xl:table-cell">
                  {@render profileName(entry)}
                </Table.Cell>
                <Table.Cell class="py-2 text-right tabular-nums group-data-[top=true]:text-accent-2">
                  <span class="@lg:hidden">{short}</span><span class="hidden @lg:inline">{full}</span>
                  {#if entry.outdated}<OutdatedMark updatedAt={entry.updated_at} />{/if}
                </Table.Cell>
                <Table.Cell class="hidden py-2 text-right text-sm text-muted-foreground @3xl:table-cell">
                  {#if entry.updated_at}
                    {#snippet updated(at: string)}
                      <time datetime={at}>{formatDistanceToNowStrict(at, { addSuffix: true })}</time>
                    {/snippet}
                    {#if entry.outdated}
                      <OutdatedMark updatedAt={entry.updated_at}>{@render updated(entry.updated_at)}</OutdatedMark>
                    {:else}
                      {@render updated(entry.updated_at)}
                    {/if}
                  {/if}
                </Table.Cell>
              </Table.Row>
            {/each}
          </Table.Body>
        </Table.Root>
      </div>
      {#if entries.some((entry) => entry.outdated)}
        <p class="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <TriangleAlertIcon class="size-4 shrink-0 text-minecraft-6" aria-hidden="true" />
          Hasn't updated recently. Hover or tap it for details.
        </p>
      {/if}
    {/if}

    {#if totalPages > 1}
      <Pagination page={pageNumber} {totalPages} baseHref="{boardHref}{modeQuery(mode)}" label="Pages, bottom" />
    {/if}
  </div>
</main>
