<script lang="ts">
  import * as Chart from "$ui/chart";
  import { BarChart } from "layerchart";

  type Datum = { label: string; value: number; color?: string };

  type Props = {
    data: Datum[];
    format: (value: number) => string;
  };

  let { data, format }: Props = $props();

  const rows = $derived(data.filter((d) => d.value > 0).toSorted((a, b) => b.value - a.value));
  const total = $derived(rows.reduce((sum, d) => sum + d.value, 0));

  function share(value: number) {
    const percent = (value / total) * 100;
    return percent < 1 ? "<1%" : `${Math.round(percent)}%`;
  }
</script>

{#if rows.length > 0}
  <!-- h-6 rows must match the 24px-per-row chart height so labels line up with bars. -->
  <div class="grid w-[min(24rem,calc(100vw-3rem))] grid-cols-[minmax(0,auto)_1fr_auto_auto] gap-x-2 text-sm">
    <ul class="min-w-0 text-right text-foreground/80">
      {#each rows as row (row.label)}
        <li class="h-6 truncate leading-6" title={row.label}>{row.label}</li>
      {/each}
    </ul>
    <Chart.Container config={{}} class="aspect-auto min-w-0" style="height: {rows.length * 24}px">
      <BarChart
        data={rows}
        orientation="horizontal"
        y="label"
        x="value"
        c="label"
        cDomain={rows.map((d) => d.label)}
        cRange={rows.map((d) => d.color ?? "var(--color-primary)")}
        bandPadding={0.3}
        padding={0}
        axis={false}
        grid={false}
        rule={false}
        tooltipContext={false}
        props={{ bars: { radius: 4, stroke: "none" } }} />
    </Chart.Container>
    <ul class="font-bold tabular-nums">
      {#each rows as row (row.label)}
        <li class="h-6 leading-6 whitespace-nowrap">{format(row.value)}</li>
      {/each}
    </ul>
    <ul class="text-right text-muted-foreground tabular-nums">
      {#each rows as row (row.label)}
        <li class="h-6 leading-6 whitespace-nowrap">{share(row.value)}</li>
      {/each}
    </ul>
  </div>
{/if}
