<script lang="ts">
  import { Label } from "$ui/label";
  import { AdditionStat } from "#lib/components/stats";
  import { RARITY_COLORS } from "#lib/shared/constants/rarities";
  import { format } from "#lib/shared/helper";

  type Props = {
    text: string;
    values: Record<string, number>;
    summary?: "total" | "best";
    formatValue?: (value: number) => string;
    rarityColors?: boolean;
    label?: string;
  };

  let {
    text,
    values,
    summary = "total",
    formatValue = (value) => format(value),
    rarityColors = false,
    label
  }: Props = $props();
</script>

<AdditionStat {text} data={formatValue(values[summary])}>
  {#if label}
    <Label>{label}</Label>
    {@render rows()}
  {:else}
    <div class="space-y-1">
      {@render rows()}
    </div>
  {/if}
</AdditionStat>

{#snippet rows()}
  {#each Object.entries(values) as [key, value] (key)}
    {#if key !== summary}
      <Label class="gap-1 capitalize">
        <span style={rarityColors ? `color: var(--§${RARITY_COLORS[key.toLowerCase()]})` : undefined}>
          {key.replaceAll("_", " ").toLowerCase()}:
        </span>
        <span class="font-bold">{formatValue(value)}</span>
      </Label>
    {/if}
  {/each}
{/snippet}
