<script lang="ts">
  import { formatLocalDateTime } from "#lib/components/dashboard/format";
  import StatusBadge from "../status-badge.svelte";

  type Props = { status: "draft" | "published"; publishedAt: Date | null; hasChanges: boolean; showDate?: boolean };
  let { status, publishedAt, hasChanges, showDate = false }: Props = $props();

  const goesLive = $derived(status === "published" && publishedAt && publishedAt > new Date() ? publishedAt : null);
</script>

<div class="flex flex-wrap items-center gap-1.5">
  {#if goesLive}
    <StatusBadge status="scheduled" />
    {#if showDate}<span class="basis-full text-xs text-muted-foreground">{formatLocalDateTime(goesLive)}</span>{/if}
  {:else}
    <StatusBadge {status} />
  {/if}
  {#if hasChanges}<StatusBadge status="changes" title="Has changes that aren’t published yet" />{/if}
</div>
