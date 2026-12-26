<script lang="ts">
  import CollapsibleCustomTrigger from "$src/lib/components/CollapsibleCustomTrigger.svelte";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import ScrollAreaItems from "$src/lib/components/ScrollAreaItems.svelte";
  import * as Avatar from "$ui/avatar";
  import * as Collapsible from "$ui/collapsible";
  import { Separator } from "$ui/separator";
  import CircleQuestionMarkIcon from "@lucide/svelte/icons/circle-question-mark";
  import Image from "@lucide/svelte/icons/image";
  import TrophyIcon from "@lucide/svelte/icons/trophy";
  import { formatDate, formatDistanceToNowStrict } from "date-fns";
  import { AdditionStat } from "#lib/components/stats";
  import { type FormattedDungeonFloor } from "#lib/shared/api/orval-generated";
  import { formatNumber, formatRunTime } from "#lib/shared/helper";

  let { catacombs, master = false }: { catacombs: FormattedDungeonFloor[] | null | undefined; master?: boolean } =
    $props();
</script>

{#if catacombs}
  <ScrollAreaItems>
    {#each catacombs as catacomb, index (index)}
      {#if catacomb.stats?.tier_completions}
        <div class="flex w-sm flex-col self-start rounded-xl border bg-background/50">
          <div class="flex w-full items-center justify-center gap-1.5 py-2 text-center font-semibold uppercase">
            <Avatar.Root class="after:rounded-none after:border-none">
              <Avatar.Image
                loading="lazy"
                src={catacomb.texture}
                alt=""
                class="size-8 rounded-none object-contain [image-rendering:pixelated]" />
              <Avatar.Fallback class="bg-transparent">
                <Image class="size-8" />
              </Avatar.Fallback>
            </Avatar.Root>
            {catacomb.name}
          </div>
          <Separator class="bg-primary" />

          <div class="space-y-4 p-4">
            <Collapsible.Root>
              <CollapsibleCustomTrigger class="h-auto py-0">Floor Stats</CollapsibleCustomTrigger>
              <Collapsible.Content class="px-5">
                {#each Object.entries(catacomb.stats) as [key, value], index (index)}
                  {#if typeof value === "object"}
                    <AdditionStat
                      class="capitalize"
                      text={key.replaceAll("_", " ")}
                      data={formatNumber(value.damage)}
                      subData="({value.type})" />
                  {:else}
                    {@render stat(key, value)}
                  {/if}
                {/each}
              </Collapsible.Content>
            </Collapsible.Root>

            {#if catacomb.best_run}
              <Collapsible.Root>
                <CollapsibleCustomTrigger class="h-auto py-0">Best Run</CollapsibleCustomTrigger>

                <Collapsible.Content class="px-5">
                  {#each Object.entries(catacomb.best_run) as [key, value], index (index)}
                    {#if key === "timestamp"}
                      <AdditionStat
                        class="capitalize"
                        text={key}
                        data={formatDistanceToNowStrict(value, { addSuffix: true })}>
                        {formatDate(value, "dd MMMM yyyy 'at' HH:mm")}
                      </AdditionStat>
                    {:else}
                      {@render stat(key, value)}
                    {/if}
                  {/each}
                </Collapsible.Content>
              </Collapsible.Root>
            {:else}
              <EmptyStat title="No Best Run" description="This player has not completed this floor" icon={TrophyIcon} />
            {/if}
          </div>
        </div>
      {/if}
    {/each}
  </ScrollAreaItems>
{:else}
  <EmptyStat
    title="No Data"
    description="This player has not played any {master ? 'Master Catacombs' : 'Catacombs'}"
    icon={CircleQuestionMarkIcon}
    class="mt-2" />
{/if}

{#snippet stat(key: string, value: string | number)}
  {const format = $derived(key.includes("time") && key !== "times_played" ? formatRunTime : formatNumber)}
  <AdditionStat
    class="capitalize"
    text={key.replaceAll("_", " ")}
    data={typeof value === "string" ? value : format(value)} />
{/snippet}
