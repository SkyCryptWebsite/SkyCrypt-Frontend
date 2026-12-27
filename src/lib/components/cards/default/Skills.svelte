<script lang="ts">
  import type { DungeonsOutput, StatsOutput } from "#lib/shared/api/orval-generated";
  import type { DefaultCardSettings } from "./schema";
  import Skillbar from "./Skillbar.svelte";

  type Props = {
    profile: StatsOutput;
    dungeons?: DungeonsOutput;
    settings: DefaultCardSettings;
  };

  const { profile, dungeons, settings }: Props = $props();

  const apiEnabled = $derived(profile.apiSettings?.skills);
  const showXP = $derived(settings.showXP);
  const skills = $derived(settings.showSkills ? profile.skills?.skills : undefined);
  const classes = $derived(settings.showDungeons ? dungeons?.classes?.classes : undefined);
</script>

{#if profile.skyblock_level?.level}
  <div class="flex gap-x-4 gap-y-2">
    <Skillbar skill="Level" skillData={profile.skyblock_level} {apiEnabled} {showXP} />
    {#if classes && skills && dungeons?.level}
      <Skillbar skill="Catacombs" skillData={dungeons.level} {apiEnabled} {showXP} />
    {/if}
  </div>
{/if}

{#if skills}
  <div class="h-px w-full rounded-full bg-foreground/30 py-px"></div>
  <div class={["grid gap-x-4 gap-y-2", classes ? "grid-cols-5" : "grid-cols-3"]}>
    {#each Object.entries(skills) as [skillName, skillData] (skillName)}
      <Skillbar skill={skillName} {skillData} {apiEnabled} {showXP} />
    {/each}
  </div>
{/if}

{#if classes}
  <div class="h-px w-full rounded-full bg-foreground/30 py-px"></div>
  <div class={["grid gap-x-4 gap-y-2", skills ? "grid-cols-5" : "grid-cols-3"]}>
    {#if !skills && dungeons?.level}
      <Skillbar skill="Catacombs" skillData={dungeons.level} {apiEnabled} {showXP} />
    {/if}
    {#each Object.entries(classes) as [className, classData] (className)}
      <Skillbar skill={className} skillData={classData} {apiEnabled} {showXP} />
    {/each}
  </div>
{/if}
