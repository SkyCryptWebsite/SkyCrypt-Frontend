<script lang="ts">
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
  <div class="grid w-[min(24rem,calc(100vw-3rem))] grid-cols-[minmax(0,auto)_1fr_auto_auto] gap-x-2 text-sm">
    <ul class="min-w-0 text-right text-foreground/80">
      {#each rows as row (row.label)}
        <li class="h-6 truncate leading-6" title={row.label}>{row.label}</li>
      {/each}
    </ul>
    <div class="min-w-0" aria-hidden="true">
      {#each rows as row (row.label)}
        <div class="flex h-6 items-center">
          <div
            class="h-4 rounded"
            style:width="{(row.value / rows[0].value) * 100}%"
            style:background={row.color ?? "var(--color-primary)"}></div>
        </div>
      {/each}
    </div>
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
