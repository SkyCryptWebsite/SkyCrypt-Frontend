<script lang="ts">
  import { format } from "numerable";
  import type { LeaderboardCategory, LeaderboardRank, StatsOutput } from "#lib/shared/api/orval-generated";
  import { formatLeaderboardValue } from "#lib/shared/leaderboards";
  import { setCardDataContext } from "..";
  import Player from "../components/Player.svelte";
  import Profile from "../default/Profile.svelte";
  import type { LeaderboardsCardSettings } from "./schema";

  type Props = {
    profile?: StatsOutput;
    ranks: LeaderboardRank[];
    categories: LeaderboardCategory[];
    settings?: LeaderboardsCardSettings;
  };

  const { profile, ranks, categories, settings }: Props = $props();

  // svelte-ignore state_referenced_locally
  setCardDataContext({ profile });

  const categoryOrder = $derived(categories.map((category) => category.id));
  const detail = (rank: LeaderboardRank) =>
    [
      formatLeaderboardValue(rank.leaderboard, rank.value, rank.raw).value,
      categories.find((category) => category.id === rank.category)?.name
    ]
      .filter(Boolean)
      .join(" · ");
  // Best rank first, then in the stats section's category order, so ties start with General and Skills.
  const best = $derived(
    ranks
      .toSorted(
        (a, b) =>
          (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
          categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)
      )
      .slice(0, 12)
  );
  const firsts = $derived(ranks.filter((rank) => rank.rank === 1).length);
  const topTen = $derived(ranks.filter((rank) => (rank.rank ?? Infinity) <= 10).length);

  const mainStyle = $derived(
    [
      "background-image: url(skycrypt-background)",
      "background-size: cover",
      "background-position: center",
      settings?.border && settings?.borderColor ? `border: 2px solid ${settings.borderColor}` : null
    ]
      .filter(Boolean)
      .join("; ")
  );
</script>

<main class="dark relative h-85 w-375 overflow-hidden rounded-xl" style={mainStyle}>
  <div class="flex h-full w-full items-start justify-start">
    <Player showMinecraftName={settings?.showMinecraftName ?? false} />
    <div
      class="relative z-50 flex h-full w-full flex-col gap-y-3 overflow-hidden rounded-xl p-2 px-4 backdrop-blur-lg backdrop-brightness-50">
      <Profile />
      {#if ranks.length === 0}
        <p class="text-2xl font-semibold text-foreground/70">Not on any leaderboard yet</p>
      {:else}
        {#if settings?.showSummary ?? true}
          <div class="flex gap-6 text-2xl font-semibold text-foreground/70">
            <span>
              <span class="font-bold {firsts > 0 ? 'text-accent-2' : 'text-foreground'}">{format(firsts)}</span> First
              Place
            </span>
            <span><span class="font-bold text-foreground">{format(topTen)}</span> Top 10</span>
            <span><span class="font-bold text-foreground">{format(ranks.length)}</span> Leaderboards</span>
          </div>
        {/if}
        <div class="flex flex-wrap gap-2">
          {#each best as rank (rank.leaderboard?.id)}
            {const board = $derived(rank.leaderboard ?? {})}
            <div class="flex w-[calc(25%-0.375rem)] flex-col rounded-xl bg-foreground/10 px-3 py-2">
              <div class="flex items-baseline gap-2 text-lg font-bold">
                <span class={(rank.rank ?? Infinity) <= 3 ? "text-accent-2" : "text-foreground/70"}>#{rank.rank}</span>
                <span class="truncate text-foreground">
                  {board.group ? `${board.group} ${board.name}` : board.name}
                </span>
              </div>
              <span class="truncate text-base font-semibold text-foreground/70">{detail(rank)}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <footer>
    <div class="absolute bottom-4 left-4 flex items-center justify-center gap-2 text-base font-bold text-white">
      <img src="skycrypt-logo" alt="SkyCrypt" class="pointer-events-none size-6 select-none" />
      <span>SkyCrypt</span>
    </div>
  </footer>
</main>
