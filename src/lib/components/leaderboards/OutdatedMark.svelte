<script lang="ts">
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import { formatDate } from "date-fns";

  let { updatedAt }: { updatedAt?: string } = $props();

  const label = $derived(
    updatedAt ? `Hasn't updated since ${formatDate(updatedAt, "PP")}` : "Hasn't updated since it left the API"
  );
</script>

<span title={label} class="ml-1 inline-flex align-[-0.125em] text-minecraft-6">
  <TriangleAlertIcon class="size-4" aria-hidden="true" />
  <span class="sr-only">{label}</span>
</span>
