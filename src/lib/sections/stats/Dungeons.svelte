<script lang="ts">
  import { getCombinedContext } from "$ctx";
  import EmptyStat from "$src/lib/components/EmptyStat.svelte";
  import SectionSubtitle from "$src/lib/components/sections/SectionSubtitle.svelte";
  import { Label } from "$ui/label";
  import { Separator } from "$ui/separator";
  import { Spinner } from "$ui/spinner";
  import LockIcon from "@lucide/svelte/icons/lock";
  import SkullIcon from "@lucide/svelte/icons/skull";
  import { Notice } from "#lib/components/notices";
  import { Section } from "#lib/components/sections";
  import { AdditionStat, DungeonCataCard, Skillbar } from "#lib/components/stats";
  import { format } from "#lib/shared/helper";

  const dungeons = $derived(getCombinedContext().current?.dungeons);

  const FLOORS = ["Entrance", "Floor 1", "Floor 2", "Floor 3", "Floor 4", "Floor 5", "Floor 6", "Floor 7"];
  const completions = $derived(
    FLOORS.map((floor) => ({
      floor,
      normal: dungeons?.catacombs?.find((f) => f.name === floor)?.stats?.tier_completions ?? 0,
      master: dungeons?.master_catacombs?.find((f) => f.name === floor)?.stats?.tier_completions ?? 0
    })).filter((d) => d.normal > 0 || d.master > 0)
  );
</script>

<Section id="Dungeons">
  {#if dungeons}
    <div class="contents space-y-4">
      {#if dungeons.level && dungeons.level.xp === 0}
        <EmptyStat title="Locked" description="This player hasn't unlocked Dungeons yet" icon={LockIcon} />
      {:else}
        <div class="flex flex-col flex-wrap justify-start gap-x-4 gap-y-2 rounded-xl border p-4 sm:flex-row">
          {#if dungeons.level}
            <Skillbar skill="Catacombs" skillData={dungeons.level} />
          {/if}
          {#if dungeons.classes && dungeons.classes.classes}
            {#each Object.entries(dungeons.classes.classes) as [className, classData], index (index)}
              <Skillbar class="sm:last:grow sm:last:basis-1/3" skill={className} skillData={classData} />
            {/each}
          {/if}
        </div>
        <div class="rounded-xl border p-4">
          {#if dungeons.classes}
            {#if dungeons.classes.selectedClass}
              <AdditionStat text="Selected Class" data={dungeons.classes.selectedClass} />
            {/if}
            {#if dungeons.classes.classAverage != null}
              <AdditionStat
                text="Class Average"
                data={format(dungeons.classes.classAverage)}
                maxed={dungeons.classes.classAverage >= 50}>
                <div class="max-w-xs space-y-2">
                  {#if dungeons.classes.totalClassExp != null}
                    <Label class="font-bold">Total Class XP: {format(dungeons.classes.totalClassExp, 2)}</Label>
                  {/if}

                  {#if dungeons.classes.totalClassExp != null && dungeons.classes.classAverageWithProgress != null}
                    <Separator />
                  {/if}

                  {#if dungeons.classes.classAverageWithProgress != null}
                    <div>
                      <Label class="font-bold">
                        Average Level: {format(dungeons.classes.classAverageWithProgress, 2)}
                      </Label>
                      <p class="text-xs text-foreground/80 italic">
                        Average class level, includes progress to next level.
                      </p>
                    </div>
                  {/if}
                  <Separator />
                  <Label class="font-bold">
                    Average Level without progress: {format(dungeons.classes.classAverage, 2)}
                  </Label>
                </div>
              </AdditionStat>
            {/if}
          {/if}
          {#if dungeons.stats}
            {#if dungeons.stats.highestFloorBeatenNormal != null}
              <AdditionStat
                text="Highest Floor Beaten (Normal)"
                data={format(dungeons.stats.highestFloorBeatenNormal)}
                maxed={dungeons.stats.highestFloorBeatenNormal === 7} />
            {/if}
            {#if dungeons.stats.highestFloorBeatenMaster != null}
              <AdditionStat
                text="Highest Floor Beaten (Master)"
                data={format(dungeons.stats.highestFloorBeatenMaster)}
                maxed={dungeons.stats.highestFloorBeatenMaster === 7} />
            {/if}
            <AdditionStat
              text="Secrets Found"
              data={format(dungeons.stats.secrets?.found ?? 0)}
              subData="({format(dungeons.stats.secrets?.secretsPerRun ?? 0, 2)} S/R)" />
          {/if}
        </div>
        {#if completions.length > 0}
          <div class="space-y-4 rounded-xl border p-4">
            <SectionSubtitle>Floor Completions</SectionSubtitle>
            <!-- The chart library is by far the largest part of this tab. -->
            <svelte:boundary>
              {const { default: DungeonCompletions } = $derived(
                await import("#lib/components/stats/DungeonCompletions.svelte")
              )}
              <DungeonCompletions {completions} />

              {#snippet pending()}
                <div class="flex h-64 items-center justify-center"><Spinner /></div>
              {/snippet}
              {#snippet failed(err, reset)}
                <Notice type="error" title="Failed to load the chart" error={err} retry={reset} />
              {/snippet}
            </svelte:boundary>
          </div>
        {/if}
        <Section id="Catacombs" class="rounded-xl border p-4">
          <SectionSubtitle>Catacombs</SectionSubtitle>
          <DungeonCataCard catacombs={dungeons.catacombs} />
        </Section>

        <Section id="Master_Catacombs" class="rounded-xl border p-4">
          <SectionSubtitle>Master Catacombs</SectionSubtitle>
          <DungeonCataCard catacombs={dungeons.master_catacombs} master={true} />
        </Section>
      {/if}
    </div>
  {:else}
    <EmptyStat title="No Data" description="This player doesn't have anything related to dungeons" icon={SkullIcon} />
  {/if}
</Section>
