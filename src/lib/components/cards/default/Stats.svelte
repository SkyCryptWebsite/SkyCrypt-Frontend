<script lang="ts">
  import { initInternalState } from "$ctx";
  import { formatDistanceToNowStrict } from "date-fns";
  import { AdditionStat } from "#lib/components/stats";
  import type { Networth, StatsOutput } from "#lib/shared/api/orval-generated";
  import { formatNumber } from "#lib/shared/helper";
  import type { DefaultCardSettings } from "./schema";

  type Props = {
    profile: StatsOutput;
    networth?: Networth;
    settings: DefaultCardSettings;
  };

  const { profile, networth, settings }: Props = $props();

  initInternalState();
</script>

<div class="flex flex-row flex-wrap gap-x-2">
  {#if networth?.normal}
    <AdditionStat text="Networth" data={formatNumber(networth.normal.networth ?? 0)} />
  {/if}
  {#if networth?.nonCosmetic}
    <AdditionStat text="Non-Cosmetic Networth" data={formatNumber(networth.nonCosmetic.networth ?? 0)} />
  {/if}

  {#if profile.bank != null && profile.personalBank != null}
    <AdditionStat text="Bank Account" data={`${formatNumber(profile.bank + profile.personalBank)} Coins`} />
  {/if}
  {#if profile.purse != null}
    <AdditionStat text="Purse" data={`${formatNumber(profile.purse)} Coins`} />
  {/if}
  {#if profile.skills?.averageSkillLevel}
    <AdditionStat text="Average Skill Level" data={profile.skills.averageSkillLevel.toFixed(2)} />
  {/if}
  {#if profile.joined != null && settings.showJoinedDate}
    <AdditionStat text="Joined" data={formatDistanceToNowStrict(profile.joined, { addSuffix: true })} />
  {/if}
  {#if profile.fairySouls && settings.showFairySouls}
    <AdditionStat
      text="Fairy Souls"
      data={`${profile.fairySouls.found} / ${profile.fairySouls.total}`}
      maxed={(profile.fairySouls.found ?? 0) >= (profile.fairySouls.total ?? 0)} />
  {/if}
</div>
