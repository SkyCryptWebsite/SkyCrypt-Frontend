<script lang="ts">
  import { resolve } from "$app/paths";
  import { getProfileContext } from "$ctx";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import { Button } from "$ui/button";
  import TrophyIcon from "@lucide/svelte/icons/trophy";
  import { format } from "numerable";
  import { SvelteSet } from "svelte/reactivity";
  import { RankCard } from "#lib/components/leaderboards";
  import { Section, SectionBoundary, SectionSubtitle } from "#lib/components/sections";
  import { getPlayerLeaderboardRanks, listLeaderboards } from "#lib/shared/api/skycrypt-api.remote";

  let { order }: { order: number } = $props();

  const PREVIEW_COUNT = 16;

  const profile = $derived(getProfileContext().current);
  const expanded = new SvelteSet<string>();

  async function loadRanks(uuid: string, profileId: string) {
    const [player, list] = await Promise.all([getPlayerLeaderboardRanks({ player: uuid }), listLeaderboards()]);
    const ranks = player.profiles?.find((p) => p.profile_id === profileId)?.ranks ?? [];
    const categories = (list.categories ?? [])
      .map((category) => ({ category, ranks: ranks.filter((rank) => rank.category === category.id) }))
      .filter(({ ranks }) => ranks.length > 0);

    return {
      size: player.size ?? 1000,
      uuid: player.uuid,
      ranks,
      categories,
      topTen: ranks.filter((rank) => (rank.rank ?? Infinity) <= 10).length,
      firsts: ranks.filter((rank) => rank.rank === 1).length
    };
  }
</script>

<Section id="Leaderboards" {order}>
  {#if profile?.uuid && profile.profile_id}
    {const uuid = $derived(profile.uuid)}
    {const profileId = $derived(profile.profile_id)}
    <SectionBoundary query={() => loadRanks(uuid, profileId)}>
      {#snippet children(data)}
        {#if data.ranks.length === 0}
          <EmptyStat
            title="Not on any leaderboard"
            description="Only the top {format(
              data.size
            )} of each leaderboard are kept, and this profile isn't in any of them yet."
            icon={TrophyIcon} />
        {:else}
          <div class="@container space-y-4">
            <div class="space-y-3">
              <dl class="grid grid-cols-1 gap-2 @md:grid-cols-3">
                <div
                  class="flex flex-col-reverse gap-1 rounded-xl border bg-background/50 p-4"
                  data-maxed={data.firsts > 0}>
                  <dt class="font-bold text-muted-foreground">First Place</dt>
                  <dd class="text-4xl font-bold tabular-nums in-data-[maxed=true]:text-accent-2">
                    {format(data.firsts)}
                  </dd>
                </div>
                <div class="flex flex-col-reverse gap-1 rounded-xl border bg-background/50 p-4">
                  <dt class="font-bold text-muted-foreground">In the Top 10</dt>
                  <dd class="text-4xl font-bold tabular-nums">{format(data.topTen)}</dd>
                </div>
                <div class="flex flex-col-reverse gap-1 rounded-xl border bg-background/50 p-4">
                  <dt class="font-bold text-muted-foreground">Leaderboards</dt>
                  <dd class="text-4xl font-bold tabular-nums">{format(data.ranks.length)}</dd>
                </div>
              </dl>
              <Button href={resolve("/leaderboards")} variant="outline" class="font-semibold">
                <TrophyIcon class="size-4" aria-hidden="true" /> All Leaderboards
              </Button>
            </div>

            {#each data.categories as { category, ranks } (category.id)}
              {const id = $derived(category.id ?? "")}
              {const open = $derived(expanded.has(id))}
              <div class="rounded-xl border p-4">
                <div class="flex items-baseline justify-between gap-4">
                  <SectionSubtitle class="my-0">{category.name}</SectionSubtitle>
                  <span class="font-bold text-muted-foreground tabular-nums">{format(ranks.length)}</span>
                </div>
                <ul id="leaderboard-ranks-{id}" class="mt-4 grid grid-cols-1 gap-x-6 gap-y-0.5 @2xl:grid-cols-2">
                  {#each open ? ranks : ranks.slice(0, PREVIEW_COUNT) as rank (rank.leaderboard?.id)}
                    <li class="min-w-0">
                      <RankCard {rank} uuid={data.uuid} {profileId} />
                    </li>
                  {/each}
                </ul>
                {#if ranks.length > PREVIEW_COUNT}
                  <Button
                    variant="outline"
                    class="mt-4 font-semibold"
                    aria-expanded={open}
                    aria-controls="leaderboard-ranks-{id}"
                    onclick={() => (open ? expanded.delete(id) : expanded.add(id))}>
                    {open ? "Show Less" : `Show All ${format(ranks.length)}`}
                  </Button>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      {/snippet}
    </SectionBoundary>
  {/if}
</Section>
