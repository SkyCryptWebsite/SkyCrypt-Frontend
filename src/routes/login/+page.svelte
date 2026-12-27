<script lang="ts">
  import { page } from "$app/state";
  import { authClient } from "$src/lib/shared/auth-client";
  import { Button } from "$ui/button";
  import * as Card from "$ui/card";
  import * as Collapsible from "$ui/collapsible";
  import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
  import SvelteSeo from "svelte-seo";
  import Captcha from "#lib/components/Captcha.svelte";
  import { safeRedirect } from "#lib/shared/safe-redirect";

  let turnstileToken: string | undefined = $state();

  const signIn = async () => {
    if (!turnstileToken) return;
    await authClient.signIn.social({
      provider: "discord",
      callbackURL: safeRedirect(page.url),
      fetchOptions: {
        headers: {
          "x-captcha-response": turnstileToken
        }
      }
    });
  };
</script>

<SvelteSeo title="Sign in | SkyCrypt" noindex={true} nofollow={true} />

<main
  class="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-md flex-col items-center-safe justify-center-safe pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))]">
  <Card.Root class="w-full glass standard:bg-transparent">
    <Card.Header class="flex flex-col items-center gap-1">
      <img src="/img/skycrypt-logo.avif" alt="SkyCrypt" class="pointer-events-none -my-4 size-24 select-none" />
      <Card.Title>Sign in to <span class="text-primary">SkyCrypt</span></Card.Title>
    </Card.Header>
    <Card.Content class="flex flex-col items-center gap-2">
      <Button
        disabled={!turnstileToken}
        onclick={signIn}
        class="w-full bg-[#5865F2] duration-300 hover:bg-[#5865F2] interact:scale-95">
        <img src="/img/icons/discord.svg" alt="" class="pointer-events-none size-5 select-none" />
        Continue with Discord
      </Button>
      <Captcha bind:turnstileToken />
    </Card.Content>
    <Card.Footer>
      <Collapsible.Root class="w-full rounded-xl border p-2">
        <Collapsible.Trigger class="group/collapsible hit-area-2 flex w-full items-center-safe">
          <ChevronDownIcon
            class="mr-2 size-4 text-muted-foreground transition-[rotate] duration-150 ease-out group-data-[state=open]/collapsible:-rotate-180" />
          What information do we request?
        </Collapsible.Trigger>
        <Collapsible.Content class="mt-2 text-xs text-balance text-muted-foreground">
          We only request your basic Discord profile (username, avatar, and banner). <br />
          We do not access your email or any other personal information. <br />
          <br />
          If this is not the case, then you may be a victim of a phishing attempt.
        </Collapsible.Content>
      </Collapsible.Root>
    </Card.Footer>
  </Card.Root>
</main>
