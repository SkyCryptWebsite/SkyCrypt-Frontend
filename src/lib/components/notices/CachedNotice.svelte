<script lang="ts">
  import * as Alert from "$ui/alert";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { formatDistanceToNowStrict } from "date-fns";

  const { since }: { since: string } = $props();
</script>

<Alert.Root role="status" class="rounded-xl bg-transparent">
  <TriangleAlert class="text-accent-4!" />
  <Alert.Title>These stats are cached</Alert.Title>
  <Alert.Description>
    Hypixel's API isn't working right now, so you're seeing data from
    {formatDistanceToNowStrict(since, {
      addSuffix: true
    })}. Reload later for new stats.
  </Alert.Description>
</Alert.Root>
