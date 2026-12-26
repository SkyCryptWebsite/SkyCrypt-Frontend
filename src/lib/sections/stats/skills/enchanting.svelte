<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import CollapsibleCustomTrigger from "$src/lib/components/CollapsibleCustomTrigger.svelte";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import * as Collapsible from "$ui/collapsible";
  import LockIcon from "@lucide/svelte/icons/lock";
  import { formatDistanceToNowStrict } from "date-fns";
  import { Chip } from "#lib/components/misc";
  import { AdditionStat } from "#lib/components/stats";

  const enchanting = $derived(getCombinedContext().current?.skills?.enchanting);
</script>

{#if enchanting}
  {#if enchanting.unlocked === false}
    <EmptyStat title="Locked" description="This player hasn't unlocked Enchanting yet" icon={LockIcon} />
  {:else}
    <Collapsible.Root open={true} class="rounded-xl border p-2">
      <CollapsibleCustomTrigger>Experiments</CollapsibleCustomTrigger>
      <Collapsible.Content>
        <ScrollAreaItems>
          {#each Object.values(enchanting.data ?? {}) as experiment, index (index)}
            <div class="flex min-w-80 flex-col items-center gap-2 rounded-xl border bg-background/50">
              <div
                class="flex w-full items-center justify-center border-b border-primary py-2 text-center font-semibold">
                {experiment.name}
              </div>
              {#if experiment.stats}
                <div class="w-full px-4">
                  {#if experiment.stats.bonusClicks}
                    <AdditionStat text="Bonus Clicks" data={experiment.stats.bonusClicks} />
                  {/if}
                  {#if experiment.stats.lastAttempt}
                    <AdditionStat
                      text="Last Attempt"
                      data={formatDistanceToNowStrict(experiment.stats.lastAttempt, { addSuffix: true })} />
                  {/if}
                  {#if experiment.stats.lastClaimed}
                    <AdditionStat
                      text="Last Claimed"
                      data={formatDistanceToNowStrict(experiment.stats.lastClaimed, { addSuffix: true })} />
                  {/if}
                </div>
                <div class="w-full space-y-4 px-4 pb-4">
                  {#each experiment.stats.games as game, index (index)}
                    <Chip image={{ src: game.texture ?? "" }} class="w-full max-w-none">
                      <div class="flex flex-col">
                        <h4 class="font-bold text-muted-foreground">{game.name}</h4>
                        <div class="flex w-full flex-col gap-0.5">
                          {#if game.attempts}
                            <AdditionStat text="Attempts" data={game.attempts} />
                          {/if}
                          {#if game.claims}
                            <AdditionStat text="Claims" data={game.claims} />
                          {/if}
                          {#if game.bestScore}
                            <AdditionStat text="Best Score" data={game.bestScore} />
                          {/if}
                        </div>
                      </div>
                    </Chip>
                  {/each}
                </div>
              {/if}
            </div>
          {/each}
        </ScrollAreaItems>
      </Collapsible.Content>
    </Collapsible.Root>
  {/if}
{/if}
