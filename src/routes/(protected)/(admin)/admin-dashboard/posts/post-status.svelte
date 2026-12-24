<script lang="ts">
  import { formatLocalDateTime } from "#lib/components/dashboard/format";
  import StatusBadge from "../status-badge.svelte";

  type Props = { status: "draft" | "published"; publishedAt: Date | null; hasChanges: boolean; showDate?: boolean };
  let { status, publishedAt, hasChanges, showDate = false }: Props = $props();

  const scheduled = $derived(status === "published" && !!publishedAt && publishedAt > new Date());
</script>

<div class="flex flex-wrap items-center gap-1.5">
  {#if status === "draft"}
    <StatusBadge status="draft" />
  {:else if scheduled && publishedAt}
    <StatusBadge status="scheduled" title="Goes live {formatLocalDateTime(publishedAt)}" />
  {:else}
    <StatusBadge status="published" />
  {/if}
  {#if showDate && scheduled && publishedAt}
    <span class="basis-full text-xs text-muted-foreground">{formatLocalDateTime(publishedAt)}</span>
  {/if}
  {#if hasChanges}<StatusBadge status="changes" title="Has changes that aren’t published yet" />{/if}
</div>
