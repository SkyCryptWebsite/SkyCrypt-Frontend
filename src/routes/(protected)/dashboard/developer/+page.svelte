<script lang="ts">
  import { Button } from "$ui/button";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { API_DOCS_URL } from "#lib/shared/constants/developer";
  import { getDashboard } from "../dashboard.remote";
  import { updateDeveloperMode } from "../developer-mode";
  import GlassCard from "../glass-card.svelte";
  import { setDeveloperMode } from "../settings/settings.remote";
  import TitleCard from "../title-card.svelte";
  import ApiAccess from "./api-access.svelte";

  const developerMode = $derived((await getDashboard()).user.developerMode);
</script>

{#snippet docs()}
  <Button variant="outline" href={API_DOCS_URL} target="_blank" rel="noopener">
    API docs
    <ExternalLinkIcon data-icon="inline-end" />
    <span class="sr-only">(opens in a new tab)</span>
  </Button>
{/snippet}

<TitleCard title="API key" description="Request access to the SkyCrypt API and manage your key." action={docs} />

<!-- `developerMode` is optimistic; the server refuses API access until it's saved. -->
{#if developerMode && !setDeveloperMode.pending}
  <ApiAccess />
{:else}
  <GlassCard
    title="Developer mode is off"
    description="Turn on developer mode to request an API key. You can turn it off again in your settings.">
    <ActionButton
      class="w-fit"
      busy={!!setDeveloperMode.pending}
      onclick={async () => {
        await updateDeveloperMode(true);
        // This button disappears later, which would drop the focus.
        document.getElementById("page-title")?.focus();
      }}>
      Turn on developer mode
    </ActionButton>
  </GlassCard>
{/if}
