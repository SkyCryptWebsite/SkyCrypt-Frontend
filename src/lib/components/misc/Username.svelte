<script lang="ts">
  import { getUsername } from "#lib/shared/api/skycrypt-api.remote";

  // The backend sends a coop member without a name when it hasn't looked the player up yet.
  const { username, uuid }: { username?: string; uuid?: string } = $props();
</script>

{#if username}
  {username}
{:else if uuid}
  <svelte:boundary onerror={() => {}}>
    {(await getUsername({ uuid })).username || "Unknown"}
    {#snippet pending()}…{/snippet}
    {#snippet failed()}Unknown{/snippet}
  </svelte:boundary>
{:else}
  Unknown
{/if}
