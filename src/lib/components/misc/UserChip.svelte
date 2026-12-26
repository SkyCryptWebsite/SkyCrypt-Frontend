<script lang="ts">
  import { resolve } from "$app/paths";
  import type { PublicProfile } from "$types";
  import * as Avatar from "$ui/avatar";
  import { Button } from "$ui/button";
  import * as HoverCard from "$ui/hover-card";
  import * as Popover from "$ui/popover";
  import { MediaQuery } from "svelte/reactivity";
  import { cn } from "#lib/shared/utils";
  import PlayerHead from "./PlayerHead.svelte";

  type Props = {
    profile: PublicProfile | null;
    /** `md` above a comment, `lg` for bylines that stand on their own, like the post header. */
    size?: "sm" | "md" | "lg";
    class?: string;
  };

  const { profile, size = "sm", class: className }: Props = $props();

  // Touch screens can't hover, so they open the profile with a tap instead.
  const canHover = new MediaQuery("(hover: hover) and (pointer: fine)", true);
  const label = $derived(profile?.minecraft?.username ?? profile?.name ?? "Deleted user");
  const stats = $derived(
    profile?.minecraft && resolve("/stats/[ign=ign]/[[profile=profile]]", { ign: profile.minecraft.username })
  );
  const initials = (name: string) => name.slice(0, 2).toUpperCase();
</script>

{#snippet card()}
  {#if profile}
    <div class="flex items-center gap-3">
      <Avatar.Root class="size-12">
        {#if profile.avatarUrl}<Avatar.Image src={profile.avatarUrl} alt="" loading="lazy" />{/if}
        <Avatar.Fallback>{initials(profile.name)}</Avatar.Fallback>
      </Avatar.Root>
      <div class="flex min-w-0 flex-col">
        <span class="truncate font-semibold text-foreground">{profile.name}</span>
        {#if profile.discordUsername}
          <span class="truncate text-sm text-muted-foreground">@{profile.discordUsername}</span>
        {/if}
      </div>
    </div>
  {/if}
{/snippet}

{#snippet triggerContent()}
  <PlayerHead uuid={profile?.minecraft?.uuid} name={label} class={{ sm: "size-4", md: "size-7", lg: "size-8" }[size]} />
  <span class="truncate">{label}</span>
{/snippet}

{#if !profile}
  <span class={cn("inline-flex min-w-0 items-center gap-2", className)}>{@render triggerContent()}</span>
{:else if canHover.current}
  <HoverCard.Root openDelay={300}>
    <HoverCard.Trigger>
      {#snippet child({ props })}
        {const look = $derived(
          cn("relative z-10 inline-flex min-w-0 items-center gap-2 rounded-sm hover:underline", className)
        )}
        {#if stats}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Resolved above. -->
          <a {...props} role={undefined} href={stats} class={look}>{@render triggerContent()}</a>
        {:else}
          <button type="button" {...props} class={look}>{@render triggerContent()}</button>
        {/if}
      {/snippet}
    </HoverCard.Trigger>
    <HoverCard.Content class="w-auto max-w-80">{@render card()}</HoverCard.Content>
  </HoverCard.Root>
{:else}
  <Popover.Root>
    <Popover.Trigger
      class={cn("relative z-10 inline-flex min-w-0 items-center gap-2 rounded-sm", className)}
      aria-label="{label}, show profile">
      {@render triggerContent()}
    </Popover.Trigger>
    <Popover.Content collisionPadding={8} class="w-auto max-w-80">
      {@render card()}
      {#if stats}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Resolved above. -->
        <Button href={stats} variant="outline" class="h-11">View stats</Button>
      {/if}
    </Popover.Content>
  </Popover.Root>
{/if}
