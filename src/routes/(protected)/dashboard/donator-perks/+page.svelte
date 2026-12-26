<script lang="ts">
  import { PUBLIC_PATREON_ANY_EMOJI_CENTS, PUBLIC_PATREON_COLORED_HEART_CENTS, PUBLIC_PATREON } from "$app/env/public";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { coloredHearts } from "$src/lib/shared/profile-emoji";
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import * as Field from "$ui/field";
  import * as Item from "$ui/item";
  import { Progress } from "$ui/progress";
  import { Spinner } from "$ui/spinner";
  import emojiData, { type EmojiMartData } from "@emoji-mart/data";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import RefreshCwIcon from "@lucide/svelte/icons/refresh-cw";
  import { onMount, tick } from "svelte";
  import { toast } from "svelte-sonner";
  import { quartOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import EmojiEditor from "#lib/components/dashboard/EmojiEditor.svelte";
  import LinkAccount from "#lib/components/dashboard/LinkAccount.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { getDashboard, verifyMembership } from "../dashboard.remote";
  import GlassCard from "../glass-card.svelte";
  import TitleCard from "../title-card.svelte";
  import { getPerks } from "./perks.remote";

  const emojis = emojiData as EmojiMartData;

  const dashboard = $derived(await getDashboard());
  const membership = $derived(dashboard.membership);
  const linked = $derived(dashboard.providers.includes("patreon"));
  const minecraftLinked = $derived(dashboard.providers.includes("mc-id"));
  const retryAt = $derived(dashboard.verificationRetryAt?.getTime() ?? 0);

  let now = $state(Date.now());
  const cooldownSeconds = $derived(Math.max(0, Math.ceil((retryAt - now) / 1000)));

  const randomEmojis = Object.values(emojis.emojis)
    .filter((emoji) => emoji.skins[0].native.length === 2)
    .map((emoji) => emoji.skins[0].native);

  let checkAfterLink = $derived(
    linked && page.url.searchParams.get("linked") === "patreon" && !page.url.searchParams.has("error")
  );

  /** A random option, other than the one showing now. */
  function pick(options: string[], current?: string) {
    let next;
    do next = options[Math.floor(Math.random() * options.length)];
    while (next === current);
    return next;
  }

  let randomHeartEmoji = $state(pick(coloredHearts));
  let randomEmoji = $state(pick(randomEmojis));

  const money = (cents: number) =>
    new Intl.NumberFormat(navigator.language || "en-US", { style: "currency", currency: "USD" }).format(cents / 100);

  async function verify() {
    if (cooldownSeconds || verifyMembership.pending) return;
    // The server starts the same minute, but a failed check doesn't send it back.
    getDashboard().set({ ...dashboard, verificationRetryAt: new Date(Date.now() + 60_000) });

    toast.promise(verifyMembership(), {
      loading: "Verifying your membership…",
      success: "Membership verified.",
      error: (error) => errorMessage(error, "Couldn’t verify your membership. Please try again in a minute.")
    });
  }

  $effect(() => {
    if (prefersReducedMotion.current) return;
    const timer = setInterval(() => {
      randomHeartEmoji = pick(coloredHearts, randomHeartEmoji);
      randomEmoji = pick(randomEmojis, randomEmoji);
    }, 1000);
    return () => clearInterval(timer);
  });

  onMount(() => {
    if (page.url.searchParams.has("linked")) {
      const url = new URL(page.url.href);
      url.searchParams.delete("linked");
      // eslint-disable-next-line svelte/no-navigation-without-resolve -- The current URL already includes the base path.
      goto(url, { shallow: true, replace: true, state: page.state });
    }
    function checkWhenReady() {
      if (checkAfterLink && !cooldownSeconds && !verifyMembership.pending) {
        checkAfterLink = false;
        void verify();
      }
    }
    tick().then(checkWhenReady);
    const timer = setInterval(() => {
      now = Date.now();
      checkWhenReady();
    }, 1000);
    return () => clearInterval(timer);
  });
</script>

{#snippet perk(title: string, cents: number, emoji: string)}
  <Item.Root>
    <Item.Media
      class="grid aspect-square grid-cols-1 grid-rows-1 rounded-full bg-foreground/5 p-4 text-2xl select-none">
      {#key emoji}
        {let currentState = $state("open")}
        <span
          data-state={currentState}
          transition:fade={{ duration: 700, easing: quartOut }}
          onoutrostart={() => (currentState = "closed")}
          class="col-start-1 row-start-1 motion-scale-in-80 motion-blur-in-xs data-[state=closed]:motion-scale-out-80 data-[state=closed]:motion-blur-out-xs">
          {emoji}
        </span>
      {/key}
    </Item.Media>
    <Item.Content>
      <Item.Title>{title}</Item.Title>
      <Item.Description>{money(cents)} in total support</Item.Description>
    </Item.Content>
  </Item.Root>
{/snippet}

<TitleCard title="Donator perks" description="Unlock profile emojis as a donator">
  {@render perk("Colored Heart", PUBLIC_PATREON_COLORED_HEART_CENTS, randomHeartEmoji)}
  {@render perk("Any Emoji", PUBLIC_PATREON_ANY_EMOJI_CENTS, randomEmoji)}
</TitleCard>

<GlassCard title="Profile Emojis" description="Manage your profile emojis">
  <svelte:boundary>
    {#snippet pending()}
      <Spinner />
    {/snippet}
    {#each await getPerks() as account (account.uuid)}
      <EmojiEditor {account} />
    {:else}
      <Empty.Root class="border">
        <Empty.Header>
          <Empty.Title>Connect your Minecraft account</Empty.Title>
          <Empty.Description>
            You need to connect your Minecraft account to choose your profile emoji. You can connect your account
            through the button below.
          </Empty.Description>
        </Empty.Header>
        <Empty.Content>
          <LinkAccount
            provider="mc-id"
            reconnect={minecraftLinked}
            callbackURL="/(protected)/dashboard/donator-perks" />
          {#if minecraftLinked}
            <Button variant="outline" href="/dashboard">Sync Minecraft accounts</Button>
          {/if}
        </Empty.Content>
      </Empty.Root>
    {/each}
  </svelte:boundary>
</GlassCard>

<GlassCard title="Patreon support" description="Check your lifetime support to unlock your emoji perks.">
  {#if membership}
    <Field.Field class="max-w-sm">
      <Field.Title class="w-full">
        <span>Lifetime support</span>
        <span class="ml-auto font-normal text-muted-foreground tabular-nums">
          {money(membership.lifetimeSupportCents)} /{" "}
          {money(PUBLIC_PATREON_ANY_EMOJI_CENTS)}
        </span>
      </Field.Title>
      <div class="relative w-full">
        <Progress
          class="border bg-transparent *:data-[slot=progress-indicator]:bg-foreground"
          value={Math.min(membership.lifetimeSupportCents, PUBLIC_PATREON_ANY_EMOJI_CENTS)}
          max={PUBLIC_PATREON_ANY_EMOJI_CENTS}
          aria-label="Lifetime support" />

        <div class="absolute inset-0 overflow-clip rounded-full border border-transparent">
          <div
            class="absolute inset-y-0 w-0.5 bg-border"
            style="left: calc((100% * {PUBLIC_PATREON_COLORED_HEART_CENTS}) / {PUBLIC_PATREON_ANY_EMOJI_CENTS})"></div>

          <div class="absolute inset-y-0 right-px w-0.5 bg-border"></div>
        </div>
      </div>
      <div class="relative w-full -translate-y-3">
        <span class="relative text-xs whitespace-nowrap text-muted-foreground">Colored Heart</span>

        <span class="absolute top-1/2 right-0 -translate-y-1/2 text-xs whitespace-nowrap text-muted-foreground">
          Any Emoji
        </span>
      </div>
    </Field.Field>
  {:else}
    <p class="text-sm text-muted-foreground">
      {#if linked}
        Your Patreon account is connected. Your lifetime support determines your emoji perks
      {:else}
        Already a patron? Link your account to check your support automatically
      {/if}
    </p>
  {/if}
  <div class="flex flex-wrap items-center gap-2">
    {#if !linked}
      <LinkAccount provider="patreon" callbackURL="/(protected)/dashboard/donator-perks" />
    {:else}
      <ActionButton
        variant="outline"
        class="tabular-nums"
        icon={RefreshCwIcon}
        busy={!!verifyMembership.pending}
        blocked={cooldownSeconds > 0}
        onclick={verify}>
        {#if verifyMembership.pending}
          Checking…
        {:else if cooldownSeconds > 0}
          Check again in {cooldownSeconds}s
        {:else}
          Check support
        {/if}
      </ActionButton>
    {/if}
    <Button variant="outline" href={PUBLIC_PATREON} target="_blank" rel="noopener noreferrer">
      Support SkyCrypt <ExternalLinkIcon />
    </Button>
  </div>
</GlassCard>
