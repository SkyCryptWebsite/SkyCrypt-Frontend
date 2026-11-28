<script lang="ts">
  import { Label } from "$ui/label";
  import { Separator } from "$ui/separator";
  import { format as numberFormat } from "numerable";
  import { AdditionStat, BreakdownChart } from "#lib/components/stats";
  import { type NetworthResult } from "#lib/shared/api/orval-generated";
  import { formatNumber, titleCase } from "#lib/shared/helper";

  const defaultPattern: string = "0,0";

  type Props = {
    networth: NetworthResult;
    title: string;
  };

  let { networth, title }: Props = $props();
</script>

<AdditionStat text={title} data={formatNumber(networth.networth ?? 0)} asterisk={true}>
  <div class="max-w-sm space-y-2">
    <div>
      <Label class="font-bold">{title}</Label>
      <p class="text-xs text-foreground/80 italic">{title} calculations by SkyHelper.</p>
    </div>
    <Separator />
    <BreakdownChart
      data={Object.entries(networth.types ?? {}).map(([key, value]) => ({
        label: titleCase(key.replace(/_/g, " ")),
        value: value.total ?? 0
      }))}
      format={(value) => formatNumber(value)} />

    <Separator />

    <p>
      Unsoulbound {title}:
      <span class="font-bold">
        {formatNumber(networth.unsoulboundNetworth ?? 0)}
      </span>
    </p>
    <p>
      Total {title}:
      <span class="font-bold">
        {numberFormat(networth.networth, defaultPattern)} ({formatNumber(networth.networth ?? 0)})
      </span>
    </p>
  </div>
</AdditionStat>
