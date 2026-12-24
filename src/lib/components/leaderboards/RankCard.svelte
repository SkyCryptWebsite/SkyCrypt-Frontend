<script lang="ts">
  import type { LeaderboardRank } from "#lib/shared/api/orval-generated";
  import { formatLeaderboardValue, rankHref } from "#lib/shared/leaderboards";
  import OutdatedMark from "./OutdatedMark.svelte";

  type Props = { rank: LeaderboardRank; uuid?: string; profileId?: string };

  let { rank, uuid, profileId }: Props = $props();

  const board = $derived(rank.leaderboard ?? {});
  const formatted = $derived(formatLeaderboardValue(board, rank.value, rank.raw));
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in leaderboards.ts. -->
<a
  href={rankHref(rank, profileId, uuid)}
  data-sveltekit-preload-data="tap"
  data-top={(rank.rank ?? Infinity) <= 3}
  title="{board.group ? `${board.group} · ` : ''}{board.name}"
  class="group grid min-h-11 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 font-bold transition-colors interact:bg-foreground/10">
  <span class="text-right text-muted-foreground tabular-nums group-data-[top=true]:text-accent-2">#{rank.rank}</span>
  <span class="truncate">
    {#if board.group}<span class="text-muted-foreground">{board.group} ·</span>{/if}
    {board.name}
  </span>
  <span class="text-right tabular-nums">
    {formatted.value}{#if rank.outdated}<OutdatedMark updatedAt={rank.updated_at} />{/if}
  </span>
</a>
