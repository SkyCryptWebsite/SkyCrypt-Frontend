<script lang="ts">
  import { page } from "$app/state";
  import StatsError from "#lib/layouts/stats/StatsError.svelte";
</script>

<StatsError status={page.status} message={page.error?.message} />
