<script lang="ts">
  import type { DungeonsOutput, Networth, StatsOutput } from "#lib/shared/api/orval-generated";
  import Frame from "../components/Frame.svelte";
  import type { DefaultCardSettings } from "./schema";
  import Skills from "./Skills.svelte";
  import Stats from "./Stats.svelte";

  type Props = {
    profile: StatsOutput;
    networth?: Networth;
    dungeons?: DungeonsOutput;
    settings: DefaultCardSettings;
  };

  const { profile, networth, dungeons, settings }: Props = $props();
</script>

<Frame {profile} {settings} class="gap-y-1.5">
  <Skills {profile} {dungeons} {settings} />
  <Stats {profile} {networth} {settings} />
</Frame>
