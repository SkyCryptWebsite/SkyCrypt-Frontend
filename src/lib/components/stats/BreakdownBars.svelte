<script lang="ts">
  import * as Chart from "$ui/chart";
  import { BarChart } from "layerchart";

  type Props = {
    rows: { label: string; value: number; color?: string }[];
  };

  let { rows }: Props = $props();
</script>

<Chart.Container config={{}} class="aspect-auto h-full min-w-0">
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
