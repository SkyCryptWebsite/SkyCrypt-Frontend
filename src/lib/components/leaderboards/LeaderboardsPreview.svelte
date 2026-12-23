<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import * as Item from "$ui/item";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import PauseIcon from "@lucide/svelte/icons/pause";
  import PlayIcon from "@lucide/svelte/icons/play";
  import TrophyIcon from "@lucide/svelte/icons/trophy";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { getLeaderboard } from "#lib/shared/api/skycrypt-api.remote";
  import { formatLeaderboardValue } from "#lib/shared/leaderboards";
  import OutdatedMark from "./OutdatedMark.svelte";
  import PlayerFace from "./PlayerFace.svelte";

  const BOARDS = [
    "skyblock_level",
    "dungeons:catacombs",
    "slayer:total",
    "networth",
    "networth_noncosmetic",
    "skill:farming",
    "skill:mining",
    "skill:combat",
    "skill:foraging"
  ];
  const PER_PAGE = 3;

  // Caught here: during SSR, an error that reaches a boundary becomes the status of the whole page.
  const boards = $derived(
    await Promise.all(
      BOARDS.map((leaderboard) => getLeaderboard({ leaderboard, mode: "all", page: 1, limit: 5 }))
    ).catch(() => [])
  );
  const pageCount = $derived(Math.ceil(boards.length / PER_PAGE));

  let current = $state(0);
  let paused = $state(false);
  let interacting = $state(false);
  const rotating = $derived(!paused && !interacting && !prefersReducedMotion.current);
</script>

{#if boards.length > 0}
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

    <div
      class="grid"
      role="group"
      aria-label="Top leaderboards"
      aria-live={rotating ? "off" : "polite"}
      onpointerenter={() => (interacting = true)}
      onpointerleave={() => (interacting = false)}
      onfocusin={() => (interacting = true)}
      onfocusout={() => (interacting = false)}>
      {#key current}
        <div
          class="col-start-1 row-start-1 grid scroll-fade-x snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-4 overflow-x-auto @xl:grid-flow-row @xl:grid-cols-2 @xl:overflow-visible @4xl:grid-cols-3"
          transition:fade={{ duration: prefersReducedMotion.current ? 0 : 300 }}>
          {#each boards.slice(current * PER_PAGE, (current + 1) * PER_PAGE) as board (board.leaderboard?.id)}
            {const info = $derived(board.leaderboard ?? {})}
            <div class="snap-start rounded-xl border p-2">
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
                      href={resolve("/stats/[ign=ign]/[[profile=profile]]", {
                        ign: username,
                        profile: entry.cute_name
                      })}
                      rel="nofollow"
                      data-sveltekit-preload-data="tap"
                      data-top={(entry.rank ?? Infinity) <= 3}
                      class="group grid min-h-10 grid-cols-[1.5rem_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 font-bold transition-colors interact:bg-foreground/10">
                      <span class="text-right text-muted-foreground tabular-nums group-data-[top=true]:text-accent-2">
                        {entry.rank}
                      </span>
                      <PlayerFace uuid={entry.uuid ?? entry.members?.[0]?.uuid} class="size-6 rounded-md" />
                      <span class="truncate">{username}</span>
                      <span class="tabular-nums">
                        {formatLeaderboardValue(info, entry.value, entry.raw).value}{#if entry.outdated}
                          <OutdatedMark updatedAt={entry.updated_at} />
                        {/if}
                      </span>
                    </a>
                  </li>
                {/each}
              </ol>
            </div>
          {/each}
        </div>
      {/key}
    </div>

    {#if pageCount > 1}
      <div class="flex items-center justify-center gap-2">
        <div class="flex h-11 items-center rounded-full">
          {#each { length: pageCount }, index (index)}
            <button
              type="button"
              aria-label="Show leaderboards {index * PER_PAGE + 1} to {Math.min((index + 1) * PER_PAGE, boards.length)}"
              aria-current={index === current ? "true" : undefined}
              onclick={() => (current = index)}
              class="group flex h-full items-center px-1.5">
              <span
                class="relative block h-2 w-2 overflow-hidden rounded-full bg-foreground/30 transition-[width,background-color] duration-300 ease-out group-hover:bg-foreground/50 group-aria-current:w-12">
                {#if index === current}
                  <span
                    class={[
                      "absolute inset-y-0 left-0 rounded-full bg-foreground",
                      prefersReducedMotion.current ? "w-full" : "animate-progress",
                      !rotating && "paused"
                    ]}
                    onanimationend={() => (current = (current + 1) % pageCount)}></span>
                {/if}
              </span>
            </button>
          {/each}
        </div>
        <button
          type="button"
          aria-label={paused ? "Start rotating leaderboards" : "Stop rotating leaderboards"}
          onclick={() => (paused = !paused)}
          class="flex items-center justify-center rounded-full p-2 transition-colors hover:bg-foreground/20">
          {#if paused}<PlayIcon class="size-4 fill-current" />{:else}<PauseIcon class="size-4 fill-current" />{/if}
        </button>
      </div>
    {/if}
  </section>
{/if}
