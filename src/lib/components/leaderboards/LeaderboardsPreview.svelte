<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import * as Item from "$ui/item";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import TrophyIcon from "@lucide/svelte/icons/trophy";
  import { getLeaderboard } from "#lib/shared/api/skycrypt-api.remote";
  import { formatLeaderboardValue } from "#lib/shared/leaderboards";
  import PlayerFace from "./PlayerFace.svelte";

  const BOARDS = ["skyblock_level", "dungeons:catacombs", "slayer:total"];

  const boards = $derived(
    await Promise.all(BOARDS.map((leaderboard) => getLeaderboard({ leaderboard, mode: "all", page: 1, limit: 5 })))
  );
</script>

<section
  class="flex flex-col gap-4 rounded-xl border glass px-4 py-3.5 glass-brightness-150 glass-contrast-60 dark:glass-brightness-50 dark:glass-contrast-100">
  <Item.Root class="p-0">
    <Item.Media variant="icon">
      <TrophyIcon class="size-6" />
    </Item.Media>
    <Item.Content>
      <Item.Title>Leaderboards</Item.Title>
      <Item.Description>The top players SkyCrypt has seen</Item.Description>
    </Item.Content>
    <Item.Actions>
      <Button href={resolve("/leaderboards")} data-sveltekit-preload-data="hover" variant="outline">
        View all
        <ArrowRight class="size-4" />
      </Button>
    </Item.Actions>
  </Item.Root>

  <div class="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
    {#each boards as board (board.leaderboard?.id)}
      {const info = $derived(board.leaderboard ?? {})}
      <div class="rounded-xl border p-2">
        <a
          href={resolve("/leaderboards/[leaderboard]", { leaderboard: info.id ?? "" })}
          data-sveltekit-preload-data="hover"
          class="flex min-h-11 items-center justify-between gap-2 rounded-lg px-2 font-bold transition-colors interact:bg-foreground/10">
          {info.name}
          <ArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
        </a>
        <ol class="mt-1">
          {#each board.entries ?? [] as entry (entry.profile_id + (entry.uuid ?? ""))}
            {const username = $derived(entry.username ?? entry.members?.[0]?.username ?? "")}
            <li>
              <a
                href={resolve("/stats/[ign=ign]/[[profile=profile]]", { ign: username, profile: entry.cute_name })}
                data-sveltekit-preload-data="tap"
                data-top={(entry.rank ?? Infinity) <= 3}
                class="group grid min-h-10 grid-cols-[1.5rem_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 font-bold transition-colors interact:bg-foreground/10">
                <span class="text-right text-muted-foreground tabular-nums group-data-[top=true]:text-accent-2"
                  >{entry.rank}</span>
                <PlayerFace uuid={entry.uuid ?? entry.members?.[0]?.uuid} class="size-6 rounded-md" />
                <span class="truncate">{username}</span>
                <span class="tabular-nums">{formatLeaderboardValue(info.unit, entry.value, entry.raw).value}</span>
              </a>
            </li>
          {/each}
        </ol>
      </div>
    {/each}
  </div>
</section>
