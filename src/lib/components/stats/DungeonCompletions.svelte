<script lang="ts">
  import * as Chart from "$ui/chart";
  import { BarChart } from "layerchart";
  import { formatNumber } from "#lib/shared/helper";

  let { completions }: { completions: { floor: string; normal: number; master: number }[] } = $props();

  const config = {
    normal: { label: "Normal", color: "var(--chart-2)" },
    master: { label: "Master", color: "var(--chart-4)" }
  } satisfies Chart.ChartConfig;

  const series = $derived(
    (["normal", "master"] as const)
      .filter((key) => completions.some((d) => d[key] > 0))
      .map((key) => ({ key, ...config[key] }))
  );
</script>

<Chart.Container {config} class="aspect-auto h-64 w-full">
  <BarChart
    data={completions}
    x="floor"
    {series}
    seriesLayout="group"
    groupPadding={0.1}
    bandPadding={0.25}
    legend={series.length > 1}
    rule={false}
    props={{
      bars: { stroke: "none", rounded: "all", radius: 4 },
      highlight: { area: { fill: "none" } },
      xAxis: { format: (d: string) => (d === "Entrance" ? "E" : d.replace("Floor ", "F")) },
      yAxis: { format: (d: number) => formatNumber(d, 0) }
    }}>
    {#snippet tooltip()}
      <Chart.Tooltip />
    {/snippet}
  </BarChart>
</Chart.Container>
