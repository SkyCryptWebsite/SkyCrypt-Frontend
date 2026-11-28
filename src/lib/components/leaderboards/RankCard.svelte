<script lang="ts">
  import { resolve } from "$app/paths";
  import type { LeaderboardRank } from "#lib/shared/api/orval-generated";
  import { entryAnchor, formatLeaderboardValue, pageForPosition } from "#lib/shared/leaderboards";

  type Props = { rank: LeaderboardRank; uuid?: string; profileId?: string };

  let { rank, uuid, profileId }: Props = $props();

  const board = $derived(rank.leaderboard ?? {});
  const formatted = $derived(formatLeaderboardValue(board.unit, rank.value, rank.raw));
  const pageNumber = $derived(pageForPosition(rank.position));
  const location = $derived(
    `${pageNumber > 1 ? `?page=${pageNumber}` : ""}#${entryAnchor(profileId, uuid, board.profile)}`
  );
</script>

<a
  href="{resolve('/leaderboards/[leaderboard]', { leaderboard: board.id ?? '' })}{location}"
  data-sveltekit-preload-data="tap"
  data-top={(rank.rank ?? Infinity) <= 3}
  title="{board.group ? `${board.group} · ` : ''}{board.name}"
  class="group grid min-h-11 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 font-bold transition-colors interact:bg-foreground/10">
  <span class="text-right text-muted-foreground tabular-nums group-data-[top=true]:text-accent-2">#{rank.rank}</span>
  <span class="truncate">
    {#if board.group}<span class="text-muted-foreground">{board.group} · </span>{/if}
    {board.name}
  </span>
  <span class="text-right tabular-nums">
    {formatted.value}{#if rank.outdated}<span class="text-muted-foreground">*</span><span class="sr-only">
        (last known value)</span
      >{/if}
  </span>
</a>
