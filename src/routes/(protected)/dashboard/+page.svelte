<script lang="ts">
  import * as Avatar from "$ui/avatar";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import RefreshCwIcon from "@lucide/svelte/icons/refresh-cw";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import LinkAccount from "#lib/components/dashboard/LinkAccount.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { getDashboard } from "./dashboard.remote";
  import GlassCard from "./glass-card.svelte";
  import MinecraftAccounts from "./minecraft-accounts.svelte";
  import { syncMinecraftAccounts } from "./minecraft.remote";

  const { user, accounts, discord } = $derived(await getDashboard());
  const linked = $derived(accounts.some((account) => account.providerId === "mc-id"));
  const avatar = $derived(
    discord?.avatarHash
      ? `https://cdn.discordapp.com/avatars/${discord.discordUserId}/${discord.avatarHash}?size=512&animated=true`
      : user.image
  );

  let needsReconnect = $state(false);

  async function sync() {
    try {
      const { reconnect } = await syncMinecraftAccounts();
      needsReconnect = reconnect;
      if (reconnect) toast.error("MC-ID no longer gives us access. Reconnect it to sync your accounts.");
      else toast.success("Minecraft accounts synced.");
    } catch (error) {
      toast.error(errorMessage(error, "Couldn’t sync with MC-ID. Please try again in a moment."));
    }
  }
</script>

<div class="mx-auto flex w-full max-w-xl flex-col gap-y-4">
  <div class="relative isolate flex w-full flex-col overflow-clip rounded-4xl border glass glass-bg-card">
    <div class="relative">
      {#if discord?.bannerHash}
        <Avatar.Root
          class="pointer-events-none relative z-20 aspect-video size-full max-h-64 overflow-clip rounded-none select-none after:rounded-none after:border-none">
          <Avatar.Image
            class="size-full rounded-none object-cover"
            src="https://cdn.discordapp.com/banners/{discord?.discordUserId}/{discord?.bannerHash}?size=1024&animated=true"
            alt="" />
        </Avatar.Root>
      {:else}
        <div class="relative z-20 aspect-video size-full max-h-64 bg-black/50"></div>
      {/if}

      <div class="pointer-events-none absolute bottom-0 left-4 isolate z-30 translate-y-16 select-none">
        {#if discord?.avatarDecorationHash}
          <Avatar.Root
            class="absolute -inset-3 z-10 block size-38 origin-center overflow-visible bg-transparent after:border-none">
            <Avatar.Image
              loading="lazy"
              class="size-full origin-center overflow-visible after:border-none"
              src="https://cdn.discordapp.com/avatar-decoration-presets/{discord?.avatarDecorationHash}"
              alt="" />
          </Avatar.Root>
        {/if}

        <Avatar.Root class="relative size-32 overflow-visible bg-transparent after:border-none">
          <Avatar.Root class="absolute z-0 size-32 overflow-hidden rounded-full bg-card">
            {#if avatar}<Avatar.Image loading="lazy" src={avatar} alt="" />{/if}

            <Avatar.Fallback>{user.name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
          </Avatar.Root>
        </Avatar.Root>
      </div>
    </div>
    <div class="relative mt-16 flex flex-row items-center gap-4 p-4">
      <div class="flex flex-col gap-1 break-all">
        <div class="flex flex-row items-center-safe gap-2">
          <h1 id="page-title" tabindex="-1" class="text-2xl font-semibold outline-none">{user.name}</h1>
          {#if discord?.primaryGuild && discord?.primaryGuild?.identity_enabled}
            <Badge variant="outline" class="px-2 py-3.5 text-base">
              <Avatar.Root class="size-4 rounded-none after:rounded-none after:border-none">
                <Avatar.Image
                  src="https://cdn.discordapp.com/guild-tag-badges/{discord?.primaryGuild?.identity_guild_id}/{discord
                    ?.primaryGuild?.badge}"
                  alt="" />
                <Avatar.Fallback>{discord.primaryGuild?.tag?.slice(0, 2).toUpperCase()}</Avatar.Fallback>
              </Avatar.Root>
              {discord.primaryGuild?.tag}
            </Badge>
          {/if}
        </div>

        <span class="text-sm">{discord?.username}</span>

        <div class="flex flex-row items-center gap-1">
          <p class="text-sm text-muted-foreground">{discord?.discordUserId}</p>
        </div>
      </div>
    </div>
  </div>

  {#snippet actions()}
    {#if needsReconnect}
      <LinkAccount provider="mc-id" reconnect />
    {:else if linked}
      <ActionButton variant="outline" icon={RefreshCwIcon} busy={!!syncMinecraftAccounts.pending} onclick={sync}>
        {syncMinecraftAccounts.pending ? "Syncing…" : "Sync"}
      </ActionButton>
    {/if}
  {/snippet}

  {#snippet description()}
    Manage your Minecraft accounts on
    <Button
      class="h-auto p-0"
      variant="link"
      href="https://mc-id.com/dashboard/connections/minecraft"
      target="_blank"
      rel="noopener">
      MC-ID<span class="sr-only">{" "}(opens in a new tab)</span>
    </Button>
  {/snippet}

  <GlassCard title="Connected Minecraft accounts" {description} action={actions}>
    {#if linked}
      <MinecraftAccounts />
    {:else}
      <Empty.Root class="border">
        <Empty.Header>
          <Empty.Title>Link your Minecraft account</Empty.Title>
          <Empty.Description>
            You need one to request an API key, or to show an emoji on your stats page if you donate. You’ll confirm
            that it’s yours on MC-ID, a separate website.
          </Empty.Description>
        </Empty.Header>
        <Empty.Content>
          <LinkAccount provider="mc-id" variant="default" />
        </Empty.Content>
      </Empty.Root>
    {/if}
  </GlassCard>
</div>
