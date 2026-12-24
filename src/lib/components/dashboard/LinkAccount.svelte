<script lang="ts">
  import { resolve } from "$app/paths";
  import type { ButtonVariant } from "$ui/button";
  import { toast } from "svelte-sonner";
  import { authClient } from "#lib/shared/auth-client";
  import ActionButton from "./ActionButton.svelte";

  let {
    provider,
    reconnect = false,
    variant = "outline",
    callbackURL = "/(protected)/dashboard"
  }: {
    provider: "patreon" | "mc-id";
    reconnect?: boolean;
    variant?: ButtonVariant;
    callbackURL?:
      | "/(protected)/dashboard"
      | "/(protected)/dashboard/donator-perks"
      | "/(protected)/dashboard/developer";
  } = $props();
  let pending = $state(false);
  const label = $derived(provider === "patreon" ? "Patreon" : "Minecraft");

  async function link() {
    pending = true;
    try {
      const { error } = await authClient.linkSocial({
        provider,
        callbackURL: resolve(callbackURL) + (provider === "patreon" ? "?linked=patreon" : ""),
        errorCallbackURL: resolve(callbackURL)
      });
      // Stays busy: the browser is leaving for the provider.
      if (!error) return;
      toast.error(error.message ?? `Unable to link ${label}.`);
    } catch {
      toast.error(`Unable to connect to ${label}. Please try again.`);
    }
    pending = false;
  }
</script>

<!-- The back button restores the page with `pending` still set. -->
<svelte:window onpageshow={(event) => event.persisted && (pending = false)} />

<ActionButton {variant} class="w-full sm:w-auto" onclick={link} busy={pending}>
  {#if pending}Connecting…{:else if reconnect}Reconnect MC-ID{:else}Link {label}{/if}
</ActionButton>
