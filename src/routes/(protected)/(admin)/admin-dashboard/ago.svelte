<script lang="ts">
  import { formatAgo, formatDateTime } from "#lib/components/dashboard/format";

  let { value }: { value: Date } = $props();
</script>

<span title={formatDateTime(value)}>{formatAgo(value)}</span>
